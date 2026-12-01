// Conexão de uma empresa do ComandaTech com a loja Nuvemshop.
//
// GET  ?code=...&state=...      retorno da autorização (URL de redirecionamento do app)
// POST { action, companyId }    start | status | disconnect  (usuário logado ou chave de serviço)
//
// Público (sem JWT) porque o GET vem do navegador do lojista; o POST confere o usuário aqui.
// A conexão só é aceita com um "state" emitido pelo start: é ele que diz qual é a empresa.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createNuvemshopClient, NUVEMSHOP_DEFAULT_USER_AGENT, NuvemshopError } from '../_shared/nuvemshop-client.ts';
import {
  authorizeUrl,
  exchangeCode,
  missingScopes,
  newState,
  NUVEMSHOP_STATE_TTL_MS,
  registerWebhooks,
  removeWebhooks,
  sha256Hex,
  storeDisplayName,
} from '../_shared/nuvemshop-auth.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const env = (name: string, fallback = '') => Deno.env.get(name) || fallback;
const WEBHOOK_URL = () => env('NUVEMSHOP_WEBHOOK_URL', 'https://api.comandatech.com.br/functions/v1/nuvemshop-webhook');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const serviceClient = () => createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));

/** Página mostrada ao lojista no fim da autorização. */
function finish(ok: boolean, message: string): Response {
  const returnUrl = env('NUVEMSHOP_RETURN_URL');
  if (returnUrl) {
    const url = new URL(returnUrl);
    url.searchParams.set('conexao', ok ? 'ok' : 'erro');
    if (!ok) url.searchParams.set('mensagem', message);
    return Response.redirect(url.toString(), 302);
  }
  return new Response(message, {
    status: ok ? 200 : 400,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

async function callback(url: URL): Promise<Response> {
  const code = url.searchParams.get('code') ?? '';
  const state = url.searchParams.get('state') ?? '';
  const appId = env('NUVEMSHOP_APP_ID');
  const clientSecret = env('NUVEMSHOP_CLIENT_SECRET');
  if (!appId || !clientSecret) return finish(false, 'Integração Nuvemshop ainda não configurada no servidor.');
  if (!code || !state) return finish(false, 'Inicie a conexão pelo ComandaTech, no menu Nuvem Shop.');

  const db = serviceClient();
  // Consome o state de uma só vez: não vale duas vezes nem depois de expirado.
  const { data: claimed, error: claimError } = await db.from('nuvemshop_oauth_states')
    .update({ used_at: new Date().toISOString() })
    .eq('state_hash', await sha256Hex(state))
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .select('company_id');
  if (claimError) throw new Error(claimError.message);
  const companyId: string | undefined = claimed?.[0]?.company_id;
  if (!companyId) return finish(false, 'Este link de conexão expirou ou já foi usado. Inicie novamente pelo ComandaTech.');

  const token = await exchangeCode({ appId, clientSecret, code });

  const { data: other, error: otherError } = await db.from('nuvemshop_connections')
    .select('company_id').eq('store_id', token.storeId).neq('company_id', companyId).neq('status', 'disconnected').limit(1);
  if (otherError) throw new Error(otherError.message);
  if (other?.length) return finish(false, 'Esta loja já está conectada a outra empresa no ComandaTech.');

  const client = createNuvemshopClient({
    storeId: token.storeId, token: token.accessToken, userAgent: env('NUVEMSHOP_USER_AGENT', NUVEMSHOP_DEFAULT_USER_AGENT),
  });
  const problems: string[] = [];
  const missing = missingScopes(token.scopes);
  if (missing.length) problems.push(`Permissões não liberadas: ${missing.join(', ')}`);

  let storeName = '';
  try {
    storeName = storeDisplayName((await client.request<{ name?: unknown }>('GET', '/store')).data?.name);
  } catch (error) {
    console.error('nuvemshop-oauth store', token.storeId, String(error));
  }

  const { error: connectionError } = await db.from('nuvemshop_connections').upsert({
    company_id: companyId,
    store_id: token.storeId,
    store_name: storeName || null,
    status: 'connected',
    scopes: token.scopes.join(','),
    connected_at: new Date().toISOString(),
    last_error: problems.join('. ') || null,
  }, { onConflict: 'company_id' });
  if (connectionError) throw new Error(connectionError.message);

  const { error: credentialError } = await db.from('nuvemshop_credentials')
    .upsert({ company_id: companyId, access_token: token.accessToken }, { onConflict: 'company_id' });
  if (credentialError) {
    await db.from('nuvemshop_connections').update({ status: 'disconnected', last_error: 'Falha ao gravar o acesso' }).eq('company_id', companyId);
    throw new Error(credentialError.message);
  }

  try {
    const failed = await registerWebhooks(client, WEBHOOK_URL());
    if (failed.length) problems.push(`Avisos não registrados: ${failed.join(', ')}`);
  } catch (error) {
    console.error('nuvemshop-oauth webhooks', token.storeId, String(error));
    problems.push('Não foi possível registrar os avisos da loja');
  }
  await db.from('nuvemshop_connections').update({ last_error: problems.join('. ') || null }).eq('company_id', companyId);

  const label = storeName ? ` "${storeName}"` : '';
  return finish(true, problems.length
    ? `Loja${label} conectada com pendências: ${problems.join('. ')}.`
    : `Loja${label} conectada ao ComandaTech. Você já pode fechar esta janela.`);
}

/** Super admin, administrador da empresa ou revendedor dela; ou chamada interna com a chave de serviço. */
async function authorize(req: Request, db: ReturnType<typeof serviceClient>, companyId: string) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return { ok: false as const, status: 401, error: 'Não autenticado' };
  if (token === env('SUPABASE_SERVICE_ROLE_KEY')) return { ok: true as const, userId: null, privileged: true };

  const { data } = await db.auth.getUser(token);
  const userId = data?.user?.id;
  if (!userId) return { ok: false as const, status: 401, error: 'Sessão inválida' };

  const { data: roles } = await db.from('user_roles').select('role').eq('user_id', userId);
  const has = (role: string) => !!roles?.some((r: { role: string }) => r.role === role);
  if (has('super_admin')) return { ok: true as const, userId, privileged: true };

  if (has('company_admin')) {
    const { data: member } = await db.from('company_users').select('id').eq('user_id', userId).eq('company_id', companyId).limit(1);
    if (member?.length) return { ok: true as const, userId, privileged: false };
  }
  const { data: resellerId } = await db.rpc('get_reseller_id', { _user_id: userId });
  if (resellerId) {
    const { data: company } = await db.from('companies').select('id').eq('id', companyId).eq('reseller_id', resellerId).limit(1);
    if (company?.length) return { ok: true as const, userId, privileged: false };
  }
  return { ok: false as const, status: 403, error: 'Somente o administrador da empresa pode gerenciar a conexão' };
}

async function action(req: Request): Promise<Response> {
  const { action: name, companyId } = await req.json().catch(() => ({}));
  if (typeof companyId !== 'string' || !UUID.test(companyId)) return json(400, { error: 'companyId inválido' });

  const db = serviceClient();
  const auth = await authorize(req, db, companyId);
  if (!auth.ok) return json(auth.status, { error: auth.error });

  if (name === 'start') {
    const appId = env('NUVEMSHOP_APP_ID');
    if (!appId || !env('NUVEMSHOP_CLIENT_SECRET')) return json(500, { error: 'Integração Nuvemshop não configurada no servidor' });
    if (!auth.privileged) {
      const { data: module } = await db.from('company_modules').select('enabled')
        .eq('company_id', companyId).eq('module_name', 'nuvemshop').maybeSingle();
      if (!module?.enabled) return json(403, { error: 'Módulo Nuvem Shop não liberado para esta empresa' });
    }
    const state = newState();
    await db.from('nuvemshop_oauth_states').delete().lt('expires_at', new Date().toISOString());
    const { error } = await db.from('nuvemshop_oauth_states').insert({
      state_hash: await sha256Hex(state),
      company_id: companyId,
      created_by: auth.userId,
      expires_at: new Date(Date.now() + NUVEMSHOP_STATE_TTL_MS).toISOString(),
    });
    if (error) throw new Error(error.message);
    return json(200, { url: authorizeUrl(appId, state), expiresInSeconds: NUVEMSHOP_STATE_TTL_MS / 1000 });
  }

  if (name !== 'status' && name !== 'disconnect') return json(400, { error: 'Ação desconhecida' });

  const { data: connection, error: connectionError } = await db.from('nuvemshop_connections')
    .select('store_id, store_name, status, scopes, connected_at, last_error').eq('company_id', companyId).maybeSingle();
  if (connectionError) throw new Error(connectionError.message);
  const { data: credential, error: credentialError } = await db.from('nuvemshop_credentials')
    .select('access_token').eq('company_id', companyId).maybeSingle();
  if (credentialError) throw new Error(credentialError.message);

  const client = connection && credential
    ? createNuvemshopClient({
      storeId: connection.store_id, token: credential.access_token,
      userAgent: env('NUVEMSHOP_USER_AGENT', NUVEMSHOP_DEFAULT_USER_AGENT),
    })
    : null;

  if (name === 'status') {
    if (!connection) return json(200, { connected: false, connection: null });
    if (!client || connection.status !== 'connected') return json(200, { connected: false, connection });
    // Somente leitura: confirma que o acesso funciona e mostra o tamanho da loja.
    try {
      const [products, categories, orders] = await Promise.all([
        client.count('/products'), client.count('/categories'), client.count('/orders'),
      ]);
      return json(200, { connected: true, connection, totals: { products, categories, orders } });
    } catch (error) {
      const status = error instanceof NuvemshopError ? error.status : 0;
      return json(200, { connected: false, connection, error: status ? `A Nuvemshop respondeu ${status}` : 'Sem resposta da Nuvemshop' });
    }
  }

  // disconnect
  let warning: string | undefined;
  if (client) {
    try {
      await removeWebhooks(client, WEBHOOK_URL());
    } catch (error) {
      console.error('nuvemshop-oauth disconnect', companyId, String(error));
      warning = 'Os avisos não puderam ser removidos na Nuvemshop';
    }
  }
  const removed = await db.from('nuvemshop_credentials').delete().eq('company_id', companyId);
  if (removed.error) throw new Error(removed.error.message);
  const updated = await db.from('nuvemshop_connections').update({ status: 'disconnected', last_error: warning ?? null }).eq('company_id', companyId);
  if (updated.error) throw new Error(updated.error.message);
  return json(200, { ok: true, warning });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  try {
    if (req.method === 'GET') return await callback(new URL(req.url));
    if (req.method === 'POST') return await action(req);
    return json(405, { error: 'method_not_allowed' });
  } catch (error) {
    console.error('nuvemshop-oauth', String(error));
    return req.method === 'GET'
      ? finish(false, 'Não foi possível concluir a conexão. Inicie novamente pelo ComandaTech.')
      : json(500, { error: 'Falha na integração Nuvemshop' });
  }
});
