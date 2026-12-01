import { describe, it, expect, vi } from 'vitest';
import { extractMessageText, isGreeting, isLoggedOut, isStaleMessage, resolveSenderPhone, REPLY_COOLDOWN_MS } from '../../supabase/functions/_shared/whatsapp-message';
import { restartAndVerify, recoverInstance, restoreConfiguration, probeSocket, probeDue, staleRestartDecision, recoverStaleInstance, type EvolutionRequest } from '../../supabase/functions/_shared/whatsapp-recovery';

const name = 'ct-fixture';
const company = '00000000-0000-0000-0000-000000000001';
const webhook = 'https://example.invalid/functions/v1/whatsapp-webhook';

function clock() {
  let time = 0;
  return { now: () => time, sleep: async (ms: number) => { time += ms; } };
}
function database(token: string | null = 'lease-1') {
  const eq = vi.fn();
  const update = vi.fn(() => ({ eq }));
  eq.mockImplementation(() => ({ eq, then: (resolve: (value: unknown) => unknown) => resolve({ error: null }) }));
  const rpc = vi.fn(async (fn: string) => ({ data: fn === 'whatsapp_claim_restart' ? token : null, error: null }));
  return { rpc, from: vi.fn(() => ({ update })), update, eq };
}

describe('WhatsApp approved greeting rules', () => {
  it('sets repetition cooldown to exactly 2 hours', () => expect(REPLY_COOLDOWN_MS).toBe(7200000));
  it('keeps the 4-hour age boundary inclusive in seconds and milliseconds', () => {
    const now = 1800000000000;
    expect(isStaleMessage(now - 14400000, now)).toBe(false);
    expect(isStaleMessage(now - 14400001, now)).toBe(true);
    expect(isStaleMessage((now - 14400000) / 1000, now)).toBe(false);
    expect(isStaleMessage((now - 14401000) / 1000, now)).toBe(true);
  });
  it.each(['oi', 'oiiii', 'oieee', 'olá', 'ola', 'olááá', 'alô', 'alo', 'cardápio', 'cardapio', 'catálogo', 'catalogo', 'boa noite', 'bom dia'])('keeps existing accent/repeated-letter activation for %s', text => expect(isGreeting(text)).toBe(true));
  it.each(['link', 'menu', 'já paguei', 'obrigado'])('does not add discarded standalone activation %s', text => expect(isGreeting(text)).toBe(false));
  it('unwraps ephemeral extended text', () => expect(extractMessageText({ ephemeralMessage: { message: { extendedTextMessage: { text: 'Oiiii' } } } })).toBe('Oiiii'));
  it.each(['imageMessage', 'documentMessage', 'videoMessage'])('extracts %s captions', field => expect(extractMessageText({ [field]: { caption: 'Olá' } })).toBe('Olá'));
  it('unwraps document-with-caption inside temporary message', () => {
    expect(extractMessageText({ ephemeralMessage: { message: { documentWithCaptionMessage: { message: { documentMessage: { caption: 'cardápio' } } } } } })).toBe('cardápio');
  });
  it('bounded extraction terminates cyclic payloads', () => {
    const cyclic: any = {}; cyclic.ephemeralMessage = { message: cyclic };
    expect(extractMessageText(cyclic)).toBe('');
  });
  it('only explicit session logout reason 401/ loggedOut requires QR', () => {
    expect(isLoggedOut({ statusReason: 401 })).toBe(true);
    expect(isLoggedOut({ disconnectionReason: 'loggedOut' })).toBe(true);
    expect(isLoggedOut({ statusReason: 408 })).toBe(false);
    expect(isLoggedOut({ status: 401 })).toBe(false);
  });
});

describe('soft restart verification', () => {
  it('reconnects using restart only, not logout, deletion or sending messages', async () => {
    const call = vi.fn(async (path: string) => path.includes('connectionState') ? { instance: { state: 'open' } } : {});
    const c = clock();
    expect(await restartAndVerify(call, name, c.sleep, c.now)).toBe(true);
    expect(call.mock.calls.map(args => args[0])).toEqual([`/instance/restart/${name}`, `/instance/connectionState/${name}`]);
  });
  it('does not call a connected session a successful restart when restart failed', async () => {
    const call = vi.fn(async () => { throw new Error('Evolution HTTP 500'); });
    await expect(restartAndVerify(call, name)).rejects.toThrow('500');
    expect(call).toHaveBeenCalledTimes(1);
  });
  it('supports the old PUT route only after explicit POST method rejection', async () => {
    const call = vi.fn(async (path: string, method?: string) => {
      if (path.includes('restart') && method === 'POST') throw new Error('Evolution HTTP 405');
      return path.includes('connectionState') ? { instance: { state: 'open' } } : {};
    });
    const c = clock();
    expect(await restartAndVerify(call, name, c.sleep, c.now)).toBe(true);
    expect(call).toHaveBeenNthCalledWith(2, `/instance/restart/${name}`, 'PUT');
  });
  it('stops polling after 10 seconds and reports failure, not proof of corruption', async () => {
    const c = clock();
    const call: EvolutionRequest = async () => ({ instance: { state: 'connecting' } });
    expect(await restartAndVerify(call, name, c.sleep, c.now)).toBe(false);
    expect(c.now()).toBe(10000);
  });
});

describe('persisted recovery orchestration', () => {
  it('a refused claim only reads connection state and never restarts', async () => {
    const db = database(null); const call = vi.fn(async () => ({ instance: { state: 'close' } }));
    const result = await recoverInstance(db, call, name, company, webhook);
    expect(result.skipped).toBe(true); expect(call).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledWith(`/instance/connectionState/${name}`);
    expect(db.rpc).toHaveBeenCalledTimes(1);
    expect(db.rpc).toHaveBeenCalledWith('whatsapp_claim_restart', { _name: name, _company: company, _manual: false });
  });
  it('passes the exact tenant and persists a verified result under its lease', async () => {
    const db = database();
    const call = vi.fn(async (path: string) => path.includes('connectionState') ? { instance: { state: 'open' } } : path.includes('settings/find') ? { alwaysOnline: false } : {});
    const result = await recoverInstance(db, call, name, company, webhook, true);
    expect(result.success).toBe(true);
    expect(db.rpc).toHaveBeenNthCalledWith(1, 'whatsapp_claim_restart', { _name: name, _company: company, _manual: true });
    expect(db.rpc).toHaveBeenLastCalledWith('whatsapp_finish_restart', expect.objectContaining({ _name: name, _token: 'lease-1', _open: true }));
    expect(db.eq).toHaveBeenCalledWith('company_id', company);
  });
  it('configuration rejection is persisted as failure even if state is open', async () => {
    const db = database();
    const call = vi.fn(async (path: string) => {
      if (path.includes('webhook/set')) throw new Error('Evolution HTTP 503');
      return { instance: { state: 'open' } };
    });
    expect((await recoverInstance(db, call, name, company, webhook, true)).success).toBe(false);
    expect(db.rpc).toHaveBeenLastCalledWith('whatsapp_finish_restart', expect.objectContaining({ _open: false }));
  });
  it('provider failure releases/persists the lease as unsuccessful', async () => {
    const db = database(); const call = vi.fn(async () => { throw new Error('Evolution HTTP 500'); });
    expect((await recoverInstance(db, call, name, company, webhook, true)).success).toBe(false);
    expect(db.rpc).toHaveBeenLastCalledWith('whatsapp_finish_restart', expect.objectContaining({ _token: 'lease-1', _open: false }));
  });
  it('does not report success if persisting the result fails', async () => {
    const db = database(); db.rpc.mockImplementation(async (fn: string) => ({ data: fn === 'whatsapp_claim_restart' ? 'lease-1' : null, error: fn === 'whatsapp_finish_restart' ? { message: 'unavailable' } as any : null }));
    const call: EvolutionRequest = async path => path.includes('settings/find') ? { alwaysOnline: false } : { instance: { state: 'open' } };
    await expect(recoverInstance(db, call, name, company, webhook, true)).rejects.toThrow('persisted');
  });
  it('preserves existing settings when disabling forced online presence', async () => {
    const call = vi.fn(async (path: string) => path.includes('settings/find') ? { alwaysOnline: true, rejectCall: true, readMessages: false, groupsIgnore: true } : {});
    await restoreConfiguration(call, name, webhook);
    expect(call).toHaveBeenLastCalledWith(`/settings/set/${name}`, 'POST', { alwaysOnline: false, rejectCall: true, readMessages: false, groupsIgnore: true });
  });
});

describe('automatic restart safety', () => {
  it.each(['open', 'connecting', undefined])('does not claim or restart for provider state %s even after a delayed close event', async state => {
    const db = database();
    const call = vi.fn(async () => ({ instance: { state } }));
    expect((await recoverInstance(db, call, name, company, webhook)).skipped).toBe(true);
    expect(db.rpc).not.toHaveBeenCalled();
    expect(call).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledWith(`/instance/connectionState/${name}`);
  });
  it('does not claim or restart when connection verification is unavailable', async () => {
    const db = database(); const call = vi.fn(async () => { throw new Error('Unavailable'); });
    await expect(recoverInstance(db, call, name, company, webhook)).rejects.toThrow('Unavailable');
    expect(db.rpc).not.toHaveBeenCalled();
  });
  it('preserves a session that reopens while the lease is claimed', async () => {
    const db = database(); let reads = 0;
    const call = vi.fn(async (path: string) => path.includes('connectionState')
      ? { instance: { state: ++reads === 1 ? 'close' : 'open' } } : { alwaysOnline: false });
    expect((await recoverInstance(db, call, name, company, webhook)).success).toBe(true);
    expect(call.mock.calls.some(([path]) => path.includes('/restart/'))).toBe(false);
    expect(db.rpc).toHaveBeenLastCalledWith('whatsapp_finish_restart', expect.objectContaining({ _open: true }));
  });
  it('still restarts a confirmed closed session under its tenant lease', async () => {
    const db = database(); let reads = 0;
    const call = vi.fn(async (path: string) => path.includes('connectionState')
      ? { instance: { state: ++reads <= 2 ? 'close' : 'open' } } : { alwaysOnline: false });
    expect((await recoverInstance(db, call, name, company, webhook)).success).toBe(true);
    expect(call).toHaveBeenCalledWith(`/instance/restart/${name}`, 'POST');
    expect(db.rpc).toHaveBeenCalledWith('whatsapp_claim_restart', { _name: name, _company: company, _manual: false });
  });
});

describe('privacy sender identity', () => {
  it('uses remoteJidAlt as the phone for a LID', () => {
    expect(resolveSenderPhone({ remoteJid: '147656781332487@lid', remoteJidAlt: '555197170371@s.whatsapp.net' })).toBe('555197170371');
  });
  it('preserves regular phone JIDs even when the alternate identity is a LID', () => {
    expect(resolveSenderPhone({ remoteJid: '555197170371@s.whatsapp.net', remoteJidAlt: '147656781332487@lid' })).toBe('555197170371');
  });
  it.each([undefined, '147656781332487@lid', '555197170371', 'invalid@s.whatsapp.net'])('never treats LID or invalid alternate %s as a phone', remoteJidAlt => {
    expect(resolveSenderPhone({ remoteJid: '147656781332487@lid', remoteJidAlt })).toBe('');
  });
  it.each(['123@g.us', 'status@broadcast', '123@newsletter'])('does not resolve non-private destination %s through its alternate', remoteJid => {
    expect(resolveSenderPhone({ remoteJid, remoteJidAlt: '555197170371@s.whatsapp.net' })).toBe('');
  });
});

describe('saudações curtas', () => {
  it('reconhece noite, tarde e dia isolados', () => {
    expect(isGreeting('Noite')).toBe(true);
    expect(isGreeting('tarde')).toBe(true);
    expect(isGreeting('Dia!')).toBe(true);
    expect(isGreeting('Oii boa noite')).toBe(true);
  });
  it('não dispara em frases comuns', () => {
    expect(isGreeting('2x frango')).toBe(false);
    expect(isGreeting('diamante')).toBe(false);
  });
});


describe('stale socket ("open" but silent) recovery', () => {
  const timeout = () => Object.assign(new Error('The operation timed out.'), { name: 'TimeoutError' });
  const T = Date.parse('2026-12-01T01:00:00Z');
  const iso = (msAgo: number) => new Date(T - msAgo).toISOString();
  const base = { failures: 2, failedSince: iso(2 * 60000), lastRestartAt: null, lastOutboundAt: null, unresponsiveInRun: 1, control: 'none' as const, now: T };

  it('probes the live socket with a read-only query of the session itself', async () => {
    const call = vi.fn(async () => ({ isBusiness: true }));
    expect(await probeSocket(call, name)).toBe('alive');
    expect(call).toHaveBeenCalledWith(`/chat/fetchBusinessProfile/${name}`, 'POST', {}, 10000);
  });
  it('only an unanswered request counts as a stuck socket', async () => {
    expect(await probeSocket(async () => { throw timeout(); }, name)).toBe('unresponsive');
    expect(await probeSocket(async () => { throw new Error('Evolution HTTP 500'); }, name)).toBe('unknown');
    expect(await probeSocket(async () => { throw new TypeError('fetch failed'); }, name)).toBe('unknown');
  });
  it('probes healthy sessions every 5 minutes and re-checks a suspect one after 2 minutes', () => {
    expect(probeDue({ probe_last_at: null }, T)).toBe(true);
    expect(probeDue({ probe_failures: 0, probe_last_at: iso(5 * 60000 - 1) }, T)).toBe(false);
    expect(probeDue({ probe_failures: 0, probe_last_at: iso(5 * 60000) }, T)).toBe(true);
    expect(probeDue({ probe_failures: 1, probe_last_at: iso(2 * 60000 - 1) }, T)).toBe(false);
    expect(probeDue({ probe_failures: 1, probe_last_at: iso(2 * 60000) }, T)).toBe(true);
  });
  it('restarts only after two silent probes at least 2 minutes apart', () => {
    expect(staleRestartDecision({ ...base, failures: 1 })).toBe('confirming');
    expect(staleRestartDecision({ ...base, failedSince: iso(2 * 60000 - 1) })).toBe('confirming');
    expect(staleRestartDecision(base)).toBe('restart');
  });
  it('never restarts the same session twice within 4 hours', () => {
    expect(staleRestartDecision({ ...base, lastRestartAt: iso(4 * 3600000 - 1) })).toBe('cooldown');
    expect(staleRestartDecision({ ...base, lastRestartAt: iso(4 * 3600000) })).toBe('restart');
  });
  it('waits while a message went out in the last 90 seconds', () => {
    expect(staleRestartDecision({ ...base, lastOutboundAt: iso(89999) })).toBe('busy');
    expect(staleRestartDecision({ ...base, lastOutboundAt: iso(90000) })).toBe('restart');
  });
  it('restarts nothing when the provider or WhatsApp is slow for everyone', () => {
    expect(staleRestartDecision({ ...base, unresponsiveInRun: 2 })).toBe('provider_issue');
    expect(staleRestartDecision({ ...base, control: 'unresponsive' })).toBe('provider_issue');
    expect(staleRestartDecision({ ...base, control: 'unknown' })).toBe('provider_issue');
    expect(staleRestartDecision({ ...base, control: 'alive' })).toBe('restart');
  });
  it('a refused database claim never touches the provider', async () => {
    const db = database(null); const call = vi.fn(async () => ({}));
    expect((await recoverStaleInstance(db, call, name, company, webhook)).skipped).toBe(true);
    expect(db.rpc).toHaveBeenCalledWith('whatsapp_claim_stale_restart', { _name: name, _company: company });
    expect(call).not.toHaveBeenCalled();
  });
  it('soft-restarts a silent open session (no logout, no deletion) and reapplies its settings', async () => {
    const db = database(); db.rpc.mockImplementation(async (fn: string) => ({ data: fn === 'whatsapp_claim_stale_restart' ? 'lease-1' : null, error: null }));
    const call = vi.fn(async (path: string) => path.includes('connectionState') ? { instance: { state: 'open' } } : path.includes('settings/find') ? { alwaysOnline: false } : {});
    expect((await recoverStaleInstance(db, call, name, company, webhook)).success).toBe(true);
    const paths = call.mock.calls.map(([path]) => path);
    expect(paths).toContain(`/instance/restart/${name}`);
    expect(paths).toContain(`/webhook/set/${name}`);
    expect(paths.some(path => /logout|delete/.test(path))).toBe(false);
    expect(db.rpc).toHaveBeenLastCalledWith('whatsapp_finish_restart', expect.objectContaining({ _token: 'lease-1', _open: true }));
  });
  it('never interrupts a session that is already reconnecting by itself', async () => {
    const db = database(); db.rpc.mockImplementation(async (fn: string) => ({ data: fn === 'whatsapp_claim_stale_restart' ? 'lease-1' : null, error: null }));
    const call = vi.fn(async (_path: string) => ({ instance: { state: 'connecting' } }));
    expect((await recoverStaleInstance(db, call, name, company, webhook)).success).toBe(false);
    expect(call.mock.calls.some(([path]) => path.includes('/restart/'))).toBe(false);
    expect(db.rpc).toHaveBeenLastCalledWith('whatsapp_finish_restart', expect.objectContaining({ _open: false }));
    expect(db.update).not.toHaveBeenCalled();
  });
});
