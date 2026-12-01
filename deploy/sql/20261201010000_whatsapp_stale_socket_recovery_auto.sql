-- Stale-socket recovery: a session that still reports "open" but no longer answers
-- WhatsApp is restarted (soft restart, no QR) only with persisted, repeated evidence.
-- Additive: new columns default to "no evidence"; existing recovery rules are unchanged.
ALTER TABLE public.whatsapp_recovery
  ADD COLUMN IF NOT EXISTS probe_failures integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS probe_failed_since timestamptz,
  ADD COLUMN IF NOT EXISTS probe_last_at timestamptz;

DO $$ BEGIN
  ALTER TABLE public.whatsapp_recovery ADD CONSTRAINT whatsapp_recovery_probe_failures_check CHECK (probe_failures BETWEEN 0 AND 10);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Same global gate and per-instance fenced lease as whatsapp_claim_restart, plus:
-- only a healthy-looking session (ready, no pending attempts), two or more consecutive
-- unanswered probes spanning at least 2 minutes with the latest one fresh, and no
-- restart of this instance in the last 4 hours.
CREATE OR REPLACE FUNCTION public.whatsapp_claim_stale_restart(_name text,_company uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.whatsapp_recovery; g public.whatsapp_recovery_gate; token uuid := gen_random_uuid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.whatsapp_instances i JOIN public.company_modules m ON m.company_id=i.company_id
    WHERE i.instance_name=_name AND i.company_id=_company AND m.module_name='whatsapp' AND m.enabled) THEN
    RETURN NULL;
  END IF;
  INSERT INTO public.whatsapp_recovery_gate(id) VALUES(true) ON CONFLICT DO NOTHING;
  SELECT * INTO g FROM public.whatsapp_recovery_gate WHERE id=true FOR UPDATE;
  IF g.lease_until > now() OR g.next_allowed_at > now() THEN RETURN NULL; END IF;
  SELECT * INTO r FROM public.whatsapp_recovery WHERE instance_name=_name AND company_id=_company FOR UPDATE;
  IF NOT FOUND OR r.lease_until > now() OR r.phase <> 'ready' OR r.attempts <> 0 THEN RETURN NULL; END IF;
  IF r.probe_failures < 2 OR r.probe_failed_since IS NULL OR r.probe_last_at IS NULL
    OR r.probe_failed_since > now() - interval '2 minutes'
    OR r.probe_last_at < now() - interval '1 minute' THEN RETURN NULL; END IF;
  IF r.last_restart_at IS NOT NULL AND r.last_restart_at > now() - interval '4 hours' THEN RETURN NULL; END IF;
  UPDATE public.whatsapp_recovery_gate SET lease_token=token,lease_until=now()+interval '45 seconds',
    next_allowed_at=now()+interval '1 minute' WHERE id=true;
  UPDATE public.whatsapp_recovery SET phase='recovering',attempts=1,
    lease_token=token,lease_until=now()+interval '45 seconds',last_restart_at=now(),checked_at=now(),
    probe_failures=0,probe_failed_since=NULL,
    detail='Conexão sem resposta do WhatsApp; reinício automático (sem QR) em andamento.' WHERE instance_name=_name;
  RETURN token;
END $$;
REVOKE ALL ON FUNCTION public.whatsapp_claim_stale_restart(text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_claim_stale_restart(text,uuid) TO service_role;
