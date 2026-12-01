// Recebe os avisos da Nuvemshop. Público (sem JWT): a autenticidade vem da assinatura HMAC.
// A Nuvemshop espera resposta 2xx em até 3 segundos, então aqui só se registra o evento
// e se atualiza o estado da conexão; pedidos são processados depois.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  handleNuvemshopEvent,
  parseNuvemshopEvent,
  verifyNuvemshopSignature,
  type WebhookStore,
} from '../_shared/nuvemshop-webhook.ts';

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { error: 'method_not_allowed' });

  const clientSecret = Deno.env.get('NUVEMSHOP_CLIENT_SECRET') ?? '';
  if (!clientSecret) return reply(500, { error: 'not_configured' });

  const rawBody = await req.text();
  if (rawBody.length > 200_000) return reply(413, { error: 'too_large' });
  if (!(await verifyNuvemshopSignature(rawBody, req.headers.get('x-linkedstore-hmac-sha256'), clientSecret))) {
    return reply(401, { error: 'invalid_signature' });
  }
  const event = parseNuvemshopEvent(rawBody);
  if (!event) return reply(400, { error: 'invalid_payload' });

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const db: WebhookStore = {
    async findConnection(storeId) {
      const rows = check(await supabase.from('nuvemshop_connections')
        .select('company_id, status, connected_at').eq('store_id', storeId)
        .order('connected_at', { ascending: false }).limit(1));
      const row = rows?.[0];
      return row ? { companyId: row.company_id, status: row.status, connectedAt: row.connected_at } : null;
    },
    async setStatus(companyId, status, error) {
      check(await supabase.from('nuvemshop_connections').update({ status, last_error: error }).eq('company_id', companyId));
    },
    async deleteCredentials(companyId) {
      check(await supabase.from('nuvemshop_credentials').delete().eq('company_id', companyId));
    },
    async deleteConnection(companyId) {
      check(await supabase.from('nuvemshop_connections').delete().eq('company_id', companyId));
    },
    async saveEvent(row) {
      check(await supabase.from('nuvemshop_webhook_events')
        .upsert(row, { onConflict: 'body_hash', ignoreDuplicates: true }));
    },
  };

  try {
    await handleNuvemshopEvent(db, event, rawBody);
    return reply(200, { ok: true });
  } catch (error) {
    console.error('nuvemshop-webhook', event.event, event.storeId, String(error));
    return reply(500, { error: 'processing_failed' }); // a Nuvemshop reenvia
  }
});
