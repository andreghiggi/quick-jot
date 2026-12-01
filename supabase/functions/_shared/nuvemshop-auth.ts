// Autorização OAuth e registro de webhooks da Nuvemshop.
// Docs: https://nuvemshop.dev/api/authentication
import type { NuvemshopClient } from './nuvemshop-client.ts';

export const NUVEMSHOP_TOKEN_URL = 'https://www.tiendanube.com/apps/authorize/token';
export const NUVEMSHOP_REQUIRED_SCOPES = ['write_products', 'write_orders'];
export const NUVEMSHOP_STATE_TTL_MS = 30 * 60 * 1000;

// Eventos assinados ao conectar uma loja.
export const NUVEMSHOP_WEBHOOK_EVENTS = [
  'app/uninstalled',
  'app/suspended',
  'app/resumed',
  'order/created',
  'order/updated',
  'order/paid',
  'order/cancelled',
  'order/edited',
];

export function authorizeUrl(appId: string, state: string): string {
  return `https://www.nuvemshop.com.br/apps/${encodeURIComponent(appId)}/authorize?state=${encodeURIComponent(state)}`;
}

const toHex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');

export function newState(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Hex(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

export type TokenResult = { accessToken: string; storeId: string; scopes: string[] };

export async function exchangeCode(
  p: { appId: string; clientSecret: string; code: string },
  fetchFn: typeof fetch = fetch,
): Promise<TokenResult> {
  const res = await fetchFn(NUVEMSHOP_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: p.appId, client_secret: p.clientSecret, grant_type: 'authorization_code', code: p.code }),
    signal: AbortSignal.timeout(20_000),
  });
  const data = await res.json().catch(() => null) as Record<string, unknown> | null;
  const storeId = String(data?.user_id ?? data?.store_id ?? '');
  const accessToken = typeof data?.access_token === 'string' ? data.access_token : '';
  if (!res.ok || !accessToken || !/^\d+$/.test(storeId)) {
    // Nunca incluir a resposta inteira: pode conter o token.
    const reason = typeof data?.error_description === 'string' ? data.error_description
      : typeof data?.error === 'string' ? data.error : `status ${res.status}`;
    throw new Error(`A Nuvemshop não liberou o acesso (${reason})`);
  }
  const scopes = String(data?.scope ?? '').split(/[,\s]+/).filter(Boolean);
  return { accessToken, storeId, scopes };
}

export function missingScopes(granted: string[]): string[] {
  return NUVEMSHOP_REQUIRED_SCOPES.filter((scope) => !granted.includes(scope));
}

type Webhook = { id: number; event: string; url: string };

/** Garante um webhook por evento apontando para a nossa função. Devolve os que falharam. */
export async function registerWebhooks(client: NuvemshopClient, url: string): Promise<string[]> {
  const existing = await client.listAll<Webhook>('/webhooks');
  const failed: string[] = [];
  for (const event of NUVEMSHOP_WEBHOOK_EVENTS) {
    if (existing.some((hook) => hook.event === event && hook.url === url)) continue;
    try {
      await client.request('POST', '/webhooks', { event, url });
    } catch {
      failed.push(event);
    }
  }
  return failed;
}

export async function removeWebhooks(client: NuvemshopClient, url: string): Promise<void> {
  const existing = await client.listAll<Webhook>('/webhooks');
  for (const hook of existing.filter((h) => h.url === url)) {
    await client.request('DELETE', `/webhooks/${hook.id}`);
  }
}

/** Nome da loja: a API devolve texto ou um objeto por idioma. */
export function storeDisplayName(name: unknown): string {
  if (typeof name === 'string') return name;
  if (name && typeof name === 'object') {
    const byLang = name as Record<string, unknown>;
    const value = byLang.pt ?? Object.values(byLang)[0];
    if (typeof value === 'string') return value;
  }
  return '';
}
