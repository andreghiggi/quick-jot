import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import {
  evolutionRequest, recoverInstance, restoreConfiguration, probeSocket, probeDue, staleRestartDecision,
  recoverStaleInstance, PROBE_TIMEOUT_MS, type EvolutionRequest, type ProbeResult,
} from '../_shared/whatsapp-recovery.ts';
import { evoServerForCompany } from '../_shared/evolution-server.ts';

type StaleCandidate = { row: any; call: EvolutionRequest; serverId: string; failures: number; failedSince: string };

Deno.serve(async (req) => {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  // The host cron authenticates; anonymous requests must never restart stores.
  if (!serviceKey || req.headers.get('Authorization') !== `Bearer ${serviceKey}`) return json(401, { error: 'Unauthorized' });
  const evoUrl = Deno.env.get('EVOLUTION_API_URL');
  const evoKey = Deno.env.get('EVOLUTION_API_KEY');
  const dbUrl = Deno.env.get('SUPABASE_URL');
  if (!evoUrl || !evoKey || !dbUrl) return json(500, { error: 'Not configured' });
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length) return json(400, { error: 'Expected empty object' });
    const db = createClient(dbUrl, serviceKey);
    const { data: rows, error } = await db.from('whatsapp_recovery').select('*')
      .in('phase', ['ready', 'retry_pending', 'recovering']).order('next_restart_at');
    if (error) return json(503, { error: 'Recovery migration unavailable' });
    const webhookUrl = `${dbUrl}/functions/v1/whatsapp-webhook`;
    // Restarts are serialized and staggered; full configuration repair stays at 10 minutes.
    const repair = Math.floor(Date.now() / 60000) % 10 === 0;
    const results: Record<string, string> = {};
    const deadline = Date.now() + 45000;
    let restarted = false;
    // Stale-socket evidence: probes of "open" sessions, persisted between runs.
    let unresponsiveInRun = 0;
    const stale: StaleCandidate[] = [];
    const aliveByServer = new Set<string>();
    const controlsByServer = new Map<string, { name: string; call: EvolutionRequest }[]>();
    const saveProbe = (row: any, patch: Record<string, unknown>) => db.from('whatsapp_recovery').update(patch)
      .eq('instance_name', row.instance_name).eq('company_id', row.company_id).eq('phase', 'ready').is('lease_token', null);
    const sorted = (rows || []).sort((a, b) => Number(b.phase !== 'ready') - Number(a.phase !== 'ready'));
    for (const row of sorted) {
      if (Date.now() > deadline) break;
      const name = row.instance_name;
      if (!/^ct-[a-zA-Z0-9-]+$/.test(name)) continue;
      if (row.lease_until && Date.parse(row.lease_until) > Date.now()) continue;
      if (row.phase === 'recovering' && row.attempts >= 2) {
        await db.from('whatsapp_recovery').update({ phase: 'blocked', detail: 'Duas tentativas interrompidas; recuperação automática bloqueada. Verificar sessão/QR.', checked_at: new Date().toISOString() })
          .eq('instance_name', name).eq('company_id', row.company_id).eq('lease_token', row.lease_token);
        continue;
      }
      const { data: module } = await db.from('company_modules').select('enabled')
        .eq('company_id', row.company_id).eq('module_name', 'whatsapp').maybeSingle();
      if (!module?.enabled) continue;
      try {
        // Cada empresa usa o servidor Evolution dela (a 2.4 só no piloto).
        const server = await evoServerForCompany(db, row.company_id);
        if (!server) { results[name] = 'server_not_configured'; continue; }
        const call = evolutionRequest(server.url, server.key);
        const state = await call(`/instance/connectionState/${name}`);
        const providerState = state?.instance?.state;
        const closed = providerState === 'close';
        if (closed && row.phase === 'ready') await db.rpc('whatsapp_observe_connection', {
          _name: name, _company: row.company_id, _state: 'close', _logged_out: false,
        });
        if (closed) {
          if ((row.probe_failures ?? 0) > 0) await saveProbe(row, { probe_failures: 0, probe_failed_since: null });
          const result = await recoverInstance(db, call, name, row.company_id, webhookUrl);
          results[name] = result.skipped ? 'deferred' : result.success ? 'reconnected_not_receipt_verified' : 'recovery_failed';
          // One restart per invocation, plus global database lease across webhook/manual calls.
          if (!result.skipped) { restarted = true; break; }
          continue;
        }
        if (repair && providerState === 'open') {
          await restoreConfiguration(call, name, webhookUrl);
          results[name] = 'configuration_repaired';
        }
        if (providerState !== 'open' || row.phase !== 'ready') {
          if ((row.probe_failures ?? 0) > 0) await saveProbe(row, { probe_failures: 0, probe_failed_since: null });
          continue;
        }
        // "open" is not proof of reception: probe the socket on a slow cadence (faster only while confirming).
        if (!probeDue(row, Date.now())) {
          const controls = controlsByServer.get(server.id) || [];
          controls.push({ name, call });
          controlsByServer.set(server.id, controls);
          continue;
        }
        // Two silent probes in one run means the provider/WhatsApp is slow for everyone: stop probing.
        if (unresponsiveInRun > 1 || Date.now() + PROBE_TIMEOUT_MS > deadline) continue;
        const probe = await probeSocket(call, name);
        const nowIso = new Date().toISOString();
        if (probe === 'unresponsive') {
          unresponsiveInRun++;
          const previous = row.probe_failures ?? 0;
          const failures = Math.min(previous + 1, 10);
          const failedSince = previous > 0 && row.probe_failed_since ? row.probe_failed_since : nowIso;
          await saveProbe(row, { probe_failures: failures, probe_failed_since: failedSince, probe_last_at: nowIso });
          stale.push({ row, call, serverId: server.id, failures, failedSince });
          results[name] = 'socket_unresponsive';
        } else {
          // Only consecutive unanswered probes count; an alive or inconclusive answer resets the evidence.
          await saveProbe(row, { probe_failures: 0, probe_failed_since: null, probe_last_at: nowIso });
          if (probe === 'alive') aliveByServer.add(server.id);
          results[name] = probe === 'alive' ? 'socket_alive' : 'probe_inconclusive';
        }
      } catch { results[name] = 'provider_unavailable'; }
    }
    // At most one stale restart per run, never in the same run as a closed-session restart.
    if (!restarted && stale.length === 1 && deadline - Date.now() >= 28000) {
      const candidate = stale[0];
      const name = candidate.row.instance_name;
      let control: ProbeResult | 'none' = aliveByServer.has(candidate.serverId) ? 'alive' : 'none';
      const ready = staleRestartDecision({
        failures: candidate.failures, failedSince: candidate.failedSince, lastRestartAt: candidate.row.last_restart_at,
        lastOutboundAt: null, unresponsiveInRun, control, now: Date.now(),
      });
      if (ready === 'restart' && control === 'none') {
        // Another session on the same provider must still answer, or nothing is restarted.
        const other = controlsByServer.get(candidate.serverId)?.[0];
        if (other) control = await probeSocket(other.call, other.name);
      }
      // Do not cut a notification being sent right now.
      const { data: lastOut } = await db.from('whatsapp_messages').select('created_at')
        .eq('company_id', candidate.row.company_id).order('created_at', { ascending: false }).limit(1).maybeSingle();
      const decision = staleRestartDecision({
        failures: candidate.failures, failedSince: candidate.failedSince, lastRestartAt: candidate.row.last_restart_at,
        lastOutboundAt: lastOut?.created_at ?? null, unresponsiveInRun, control, now: Date.now(),
      });
      if (decision === 'restart' && deadline - Date.now() >= 28000) {
        try {
          const result = await recoverStaleInstance(db, candidate.call, name, candidate.row.company_id, webhookUrl);
          results[name] = result.skipped ? 'stale_deferred' : result.success ? 'stale_restarted_not_receipt_verified' : 'stale_restart_failed';
        } catch { results[name] = 'stale_restart_unavailable'; }
      } else {
        results[name] = `socket_unresponsive_${decision}`;
      }
    }
    console.log('[whatsapp-auto-heal]', JSON.stringify(results));
    return json(200, { ok: true, results });
  } catch { return json(500, { error: 'Recovery check failed' }); }
});
