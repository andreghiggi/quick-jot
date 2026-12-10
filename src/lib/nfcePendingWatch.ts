/**
 * Regras da espera pós-venda da NFC-e (telas de finalização).
 * Tudo aqui é somente leitura: nunca dispara nova emissão.
 */

/** Tempo máximo que a tela segura o operador esperando a nota já enviada. */
export const NFCE_PENDING_MAX_WAIT_MS = 45000;
/** Intervalo mínimo entre buscas pelo identificador da venda no emissor. */
export const NFCE_RECONCILE_MIN_GAP_MS = 6000;

export function isNfcePending(status?: string | null): boolean {
  return status === 'processando' || status === 'pendente';
}

/**
 * Como acompanhar uma nota pendente: pelo identificador do emissor quando
 * existe; sem ele (retorno perdido por demora), pelo identificador da venda.
 */
export function pendingNfceLookup(
  record: { nfce_id?: string | null; external_id?: string | null } | null | undefined,
): 'consult' | 'reconcile' | 'none' {
  if (!record) return 'none';
  if (record.nfce_id) return 'consult';
  if (String(record.external_id || '').trim()) return 'reconcile';
  return 'none';
}

/**
 * A tela só fica travada no "aguardando" enquanto há algo a esperar:
 * emissão em andamento, ou nota registrada ainda pendente dentro do prazo.
 */
export function postSaleWaiting(input: {
  emitting: boolean;
  hasRecord: boolean;
  status?: string | null;
  waitExpired: boolean;
}): boolean {
  if (input.emitting) return true;
  if (!input.hasRecord) return false;
  return isNfcePending(input.status) && !input.waitExpired;
}

/** Motivo real devolvido pelo serviço fiscal, quando o corpo do erro o traz. */
export function nfceProxyErrorText(body: unknown): string | undefined {
  if (!body) return undefined;
  if (typeof body === 'string') {
    const text = body.trim();
    if (!text) return undefined;
    try {
      return nfceProxyErrorText(JSON.parse(text)) ?? text.slice(0, 300);
    } catch {
      return text.slice(0, 300);
    }
  }
  if (typeof body !== 'object') return undefined;
  const b = body as Record<string, any>;
  const inner = b.data && typeof b.data === 'object' ? b.data : {};
  const pick = (o: Record<string, any>) =>
    o.motivo_rejeicao || o.xMotivo || o.motivo || o.mensagem_sefaz || o.mensagem || o.erro || o.error || o.message;
  const direct = pick(b) || pick(inner);
  if (direct) return typeof direct === 'string' ? direct : JSON.stringify(direct);
  if (Array.isArray(b.erros) && b.erros.length) {
    return b.erros.map((e: any) => e?.mensagem || e?.message || JSON.stringify(e)).join(' | ');
  }
  if (b.raw) return String(b.raw).slice(0, 300);
  return undefined;
}
