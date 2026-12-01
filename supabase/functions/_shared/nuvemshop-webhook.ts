// Regras de recebimento dos webhooks da Nuvemshop.
// Docs: https://nuvemshop.dev/api/resources/2025-03/webhook
import { sha256Hex } from './nuvemshop-auth.ts';

/** Confere x-linkedstore-hmac-sha256: HMAC-SHA256 (hex) do corpo original com o client_secret. */
export async function verifyNuvemshopSignature(rawBody: string, header: string | null, clientSecret: string): Promise<boolean> {
  if (!header || !clientSecret || !/^[0-9a-fA-F]{64}$/.test(header)) return false;
  const signature = Uint8Array.from(header.match(/../g)!, (h) => parseInt(h, 16));
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(clientSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'],
  );
  return crypto.subtle.verify('HMAC', key, signature, new TextEncoder().encode(rawBody));
}

export type NuvemshopEvent = {
  storeId: string;
  event: string;
  resourceId: string | null;
  launchTs: number | null;
  payload: Record<string, unknown>;
};

export function parseNuvemshopEvent(rawBody: string): NuvemshopEvent | null {
  let payload: Record<string, unknown>;
  try { payload = JSON.parse(rawBody); } catch { return null; }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const storeId = String(payload.store_id ?? '');
  if (!/^\d+$/.test(storeId)) return null;

  // Os avisos obrigatórios de privacidade podem chegar sem o campo "event".
  let event = typeof payload.event === 'string' ? payload.event : '';
  if (!event) {
    if (payload.data_request) event = 'customers/data_request';
    else if (payload.orders_to_redact) event = 'customer/redact';
    else if (Object.keys(payload).length === 1) event = 'store/redact';
    else return null;
  }
  if (event === 'app/store_redact') event = 'store/redact';

  const launch = Number(payload.event_launch_ts);
  return {
    storeId,
    event,
    resourceId: payload.id === undefined || payload.id === null ? null : String(payload.id),
    launchTs: Number.isFinite(launch) && launch > 0 ? launch : null,
    payload,
  };
}

export type Connection = { companyId: string; status: string; connectedAt: string | null };

export type WebhookStore = {
  findConnection(storeId: string): Promise<Connection | null>;
  setStatus(companyId: string, status: 'connected' | 'disconnected' | 'suspended', error: string | null): Promise<void>;
  deleteCredentials(companyId: string): Promise<void>;
  deleteConnection(companyId: string): Promise<void>;
  /** Grava o evento; um corpo repetido é ignorado. */
  saveEvent(row: {
    body_hash: string; store_id: string; company_id: string | null; event: string;
    resource_id: string | null; payload: Record<string, unknown>; status: 'pending' | 'done' | 'ignored';
  }): Promise<void>;
};

/**
 * Aplica o evento. As mudanças de estado são repetíveis e acontecem antes do registro:
 * se algo falhar, a Nuvemshop reenvia e nada se perde.
 * Pedidos e solicitações de dados ficam "pending" para processamento posterior.
 */
export async function handleNuvemshopEvent(db: WebhookStore, e: NuvemshopEvent, rawBody: string): Promise<void> {
  const connection = await db.findConnection(e.storeId);
  let status: 'pending' | 'done' | 'ignored' = connection ? 'pending' : 'ignored';
  let companyId = connection?.companyId ?? null;

  if (e.event === 'app/uninstalled' && connection) {
    // Reenvio atrasado de uma desinstalação anterior não pode derrubar uma reconexão.
    const connectedAt = connection.connectedAt ? Date.parse(connection.connectedAt) / 1000 : 0;
    if (e.launchTs && e.launchTs < Math.floor(connectedAt)) {
      status = 'ignored';
    } else {
      await db.deleteCredentials(connection.companyId);
      await db.setStatus(connection.companyId, 'disconnected', 'Aplicativo removido na Nuvemshop');
      status = 'done';
    }
  } else if (e.event === 'app/suspended' && connection) {
    if (connection.status === 'connected') await db.setStatus(connection.companyId, 'suspended', 'Acesso suspenso pela Nuvemshop');
    status = 'done';
  } else if (e.event === 'app/resumed' && connection) {
    if (connection.status === 'suspended') await db.setStatus(connection.companyId, 'connected', null);
    status = 'done';
  } else if (e.event === 'store/redact') {
    if (connection) {
      await db.deleteCredentials(connection.companyId);
      await db.deleteConnection(connection.companyId);
    }
    // Há dados da loja a excluir nas demais tabelas: fica pendente para acompanhamento.
    status = 'pending';
  } else if (e.event === 'customer/redact' || e.event === 'customers/data_request') {
    status = 'pending';
    companyId = connection?.companyId ?? null;
  }

  await db.saveEvent({
    body_hash: await sha256Hex(rawBody),
    store_id: e.storeId,
    company_id: companyId,
    event: e.event,
    resource_id: e.resourceId,
    payload: e.payload,
    status,
  });
}
