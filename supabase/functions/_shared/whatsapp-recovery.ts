export type EvolutionRequest = (path: string, method?: string, body?: unknown, timeoutMs?: number) => Promise<any>;
export function evolutionRequest(baseUrl: string, apiKey: string): EvolutionRequest {
  return async (path, method = 'GET', body, timeoutMs = 5000) => {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method, headers: { apikey: apiKey, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.error === true) throw new Error(`Evolution HTTP ${response.status}`);
    return data;
  };
}
export async function restoreConfiguration(call: EvolutionRequest, name: string, webhookUrl: string) {
  const events = ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'];
  await call(`/webhook/set/${name}`, 'POST', {
    webhook: { enabled: true, url: webhookUrl, byEvents: false, base64: false, events },
    url: webhookUrl, enabled: true, webhook_by_events: false, webhook_base64: false, events,
  });
  const settings = await call(`/settings/find/${name}`);
  if (!settings || typeof settings !== 'object') throw new Error('Settings unavailable');
  if (settings.alwaysOnline !== false) {
    await call(`/settings/set/${name}`, 'POST', { ...settings, alwaysOnline: false });
  }
}
export async function restartAndVerify(call: EvolutionRequest, name: string,
  sleep: (ms: number) => Promise<void> = ms => new Promise(resolve => setTimeout(resolve, ms)),
  now: () => number = Date.now) {
  // v2.3.x uses POST; older v2 versions use PUT. Retry only explicit route/method rejection.
  try { await call(`/instance/restart/${name}`, 'POST'); }
  catch (error) {
    if (!(error instanceof Error) || !/^Evolution HTTP (404|405)$/.test(error.message)) throw error;
    await call(`/instance/restart/${name}`, 'PUT');
  }
  const deadline = now() + 10000;
  while (now() < deadline) {
    const remaining = deadline - now();
    try {
      const result = await call(`/instance/connectionState/${name}`, 'GET', undefined, Math.min(1500, remaining));
      if (result?.instance?.state === 'open') return true;
    } catch { /* transient polling errors are not proof of logout */ }
    const wait = Math.min(1000, deadline - now());
    if (wait > 0) await sleep(wait);
  }
  return false;
}
export async function recoverInstance(db: any, call: EvolutionRequest, name: string, companyId: string,
  webhookUrl: string, manual = false) {
  // Recheck the provider even for a close webhook: that event may be delayed.
  // Unknown/unavailable/connecting state must fail safe without claiming a restart.
  if (!manual) {
    const state = await call(`/instance/connectionState/${name}`);
    if (state?.instance?.state !== 'close') return {
      success: false, skipped: true, error: 'Reinício automático permitido somente para conexão confirmada como desconectada.',
    };
  }
  const { data: token, error } = await db.rpc('whatsapp_claim_restart', {
    _name: name, _company: companyId, _manual: manual,
  });
  if (error) throw new Error('Recovery storage unavailable');
  if (!token) return { success: false, skipped: true, error: 'Recuperação bloqueada ou outra conexão está sendo recuperada. Aguarde um minuto e atualize.' };
  let open = false;
  let configured = false;
  let detail = 'A conexão não voltou em 10 segundos; verificar a sessão/QR. Duas falhas bloqueiam novas tentativas automáticas.';
  try {
    // The lease claim may race with a natural reconnect. Never restart it if it reopened.
    const state = manual ? null : await call(`/instance/connectionState/${name}`);
    if (!manual && state?.instance?.state === 'open') {
      open = true;
    } else {
      if (!manual && state?.instance?.state !== 'close') throw new Error('Connection no longer confirmed closed');
      open = await restartAndVerify(call, name);
    }
    if (open) {
      await restoreConfiguration(call, name, webhookUrl);
      configured = true;
      detail = 'Sessão conectada e ajustes aplicados; aguarda mensagem real para confirmar recebimento.';
    }
  } catch {
    detail = 'Falha ao reiniciar ou reconfigurar a conexão; verificar sessão/QR. Novas tentativas automáticas são limitadas.';
  } finally {
    const { error: finishError } = await db.rpc('whatsapp_finish_restart', {
      _name: name, _token: token, _open: open && configured, _detail: detail,
    });
    if (finishError) throw new Error('Recovery result could not be persisted');
    const { error: statusError } = await db.from('whatsapp_instances').update({ status: open ? 'connected' : 'disconnected' })
      .eq('instance_name', name).eq('company_id', companyId);
    if (statusError) throw new Error('Connection status could not be persisted');
  }
  return { success: open && configured, state: open ? 'open' : 'close', error: open && configured ? undefined : detail };
}

// ── Stale socket ("open" but no longer answering WhatsApp) ─────────────────────────
// The probe is an uncached Baileys IQ query (business profile of the session's own number)
// that must round-trip to WhatsApp through the live socket; a healthy session answers in
// well under a second. Only an accepted request that gets no answer within the timeout is
// evidence of a stuck socket. Any HTTP answer, even an error, is inconclusive.
export const PROBE_TIMEOUT_MS = 10000;
export const PROBE_HEALTHY_INTERVAL_MS = 5 * 60000;
export const PROBE_CONFIRM_INTERVAL_MS = 2 * 60000;
export const STALE_RESTART_COOLDOWN_MS = 4 * 60 * 60000;
export const OUTBOUND_QUIET_MS = 90000;
export type ProbeResult = 'alive' | 'unresponsive' | 'unknown';
export type StaleDecision = 'restart' | 'confirming' | 'cooldown' | 'busy' | 'provider_issue';

export async function probeSocket(call: EvolutionRequest, name: string): Promise<ProbeResult> {
  try {
    await call(`/chat/fetchBusinessProfile/${name}`, 'POST', {}, PROBE_TIMEOUT_MS);
    return 'alive';
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return timedOut ? 'unresponsive' : 'unknown';
  }
}

export function probeDue(row: { probe_failures?: number | null; probe_last_at?: string | null }, now: number): boolean {
  const last = row.probe_last_at ? Date.parse(row.probe_last_at) : NaN;
  if (!Number.isFinite(last)) return true;
  return now - last >= ((row.probe_failures ?? 0) > 0 ? PROBE_CONFIRM_INTERVAL_MS : PROBE_HEALTHY_INTERVAL_MS);
}

const age = (iso: string | null | undefined, now: number) => {
  const at = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(at) ? now - at : Infinity;
};

// failures counts consecutive unanswered probes including the current one. control is a
// probe of another session on the same provider in this run ('none' when there is none):
// if it also fails, the provider or WhatsApp is slow for everyone and nothing restarts.
export function staleRestartDecision(i: {
  failures: number; failedSince: string | null; lastRestartAt: string | null; lastOutboundAt: string | null;
  unresponsiveInRun: number; control: ProbeResult | 'none'; now: number;
}): StaleDecision {
  if (i.unresponsiveInRun > 1 || i.control === 'unresponsive' || i.control === 'unknown') return 'provider_issue';
  if (i.failures < 2 || age(i.failedSince, i.now) < PROBE_CONFIRM_INTERVAL_MS) return 'confirming';
  if (age(i.lastRestartAt, i.now) < STALE_RESTART_COOLDOWN_MS) return 'cooldown';
  if (age(i.lastOutboundAt, i.now) < OUTBOUND_QUIET_MS) return 'busy';
  return 'restart';
}

export async function recoverStaleInstance(db: any, call: EvolutionRequest, name: string, companyId: string, webhookUrl: string) {
  // The database re-checks every guard (evidence, 4h cooldown, global lease) atomically.
  const { data: token, error } = await db.rpc('whatsapp_claim_stale_restart', { _name: name, _company: companyId });
  if (error) throw new Error('Recovery storage unavailable');
  if (!token) return { success: false, skipped: true, error: 'Reinício automático bloqueado pelas travas de segurança.' };
  let open = false;
  let configured = false;
  let attempted = false;
  let detail = 'Conexão sem resposta do WhatsApp; o reinício sem QR não reabriu em 10 segundos.';
  try {
    // A session already reconnecting by itself is never interrupted.
    const state = (await call(`/instance/connectionState/${name}`))?.instance?.state;
    if (state !== 'open' && state !== 'close') {
      detail = 'Conexão já estava se reconectando sozinha; nenhum reinício foi feito.';
      throw new Error('Provider is reconnecting');
    }
    attempted = true;
    open = await restartAndVerify(call, name);
    if (open) {
      await restoreConfiguration(call, name, webhookUrl);
      configured = true;
      detail = 'Conexão sem resposta do WhatsApp reiniciada automaticamente (sem QR); ajustes reaplicados.';
    }
  } catch {
    if (attempted) detail = 'Falha ao reiniciar ou reconfigurar a conexão sem resposta; novas tentativas automáticas são limitadas.';
  } finally {
    const { error: finishError } = await db.rpc('whatsapp_finish_restart', {
      _name: name, _token: token, _open: open && configured, _detail: detail,
    });
    if (finishError) throw new Error('Recovery result could not be persisted');
    if (attempted) {
      const { error: statusError } = await db.from('whatsapp_instances').update({ status: open ? 'connected' : 'disconnected' })
        .eq('instance_name', name).eq('company_id', companyId);
      if (statusError) throw new Error('Connection status could not be persisted');
    }
  }
  return { success: open && configured, state: open ? 'open' : 'close', error: open && configured ? undefined : detail };
}
