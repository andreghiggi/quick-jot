-- Run with psql -v ON_ERROR_STOP=1 -f supabase/tests/whatsapp_recovery.sql.
-- This is one rolled-back transaction: no provider calls or persistent changes.
BEGIN;
DO $$
DECLARE n text; c uuid; other_n text; other_c uuid; token uuid; second uuid; p text; a integer; scheduled timestamptz; base timestamptz := '2026-11-21 20:00:00+00';
BEGIN
  SELECT i.instance_name,i.company_id INTO n,c FROM public.whatsapp_instances i
    JOIN public.company_modules m ON m.company_id=i.company_id AND m.module_name='whatsapp' AND m.enabled
    WHERE i.instance_name LIKE 'ct-%' LIMIT 1;
  IF n IS NULL THEN RAISE EXCEPTION 'No eligible fixture instance; recovery rules not tested'; END IF;
  SELECT instance_name,company_id INTO other_n,other_c FROM public.whatsapp_instances WHERE company_id<>c LIMIT 1;
  IF other_n IS NULL THEN RAISE EXCEPTION 'Second tenant fixture required'; END IF;
  INSERT INTO public.whatsapp_recovery(instance_name,company_id) VALUES(n,c) ON CONFLICT DO NOTHING;
  INSERT INTO public.whatsapp_recovery_gate(id) VALUES(true) ON CONFLICT DO NOTHING;
  UPDATE public.whatsapp_recovery_gate SET lease_until=NULL,lease_token=NULL,next_allowed_at=now();
  UPDATE public.whatsapp_recovery SET phase='ready',attempts=0,lease_token=NULL,lease_until=NULL,next_restart_at=now()+interval '1 minute' WHERE instance_name=n;
  scheduled := public.whatsapp_next_restart(n,base);
  ASSERT scheduled > base AND scheduled <= base+interval '4 hours', 'stagger within 4 hours';
  ASSERT public.whatsapp_next_restart(n,scheduled)=scheduled+interval '4 hours', 'exact four hour cycle';
  ASSERT public.whatsapp_claim_restart(n,c,false) IS NULL, 'preventive claim cannot run early';
  UPDATE public.whatsapp_recovery SET next_restart_at=now()-interval '1 minute' WHERE instance_name=n;
  ASSERT public.whatsapp_claim_restart(n,'00000000-0000-0000-0000-000000000000'::uuid,false) IS NULL, 'tenant mismatch denied';
  token := public.whatsapp_claim_restart(n,c,false);
  ASSERT token IS NOT NULL, 'due restart claimed';
  UPDATE public.whatsapp_recovery SET phase='ready',attempts=0,lease_until=NULL,next_restart_at=now()-interval '1 minute' WHERE instance_name=other_n;
  ASSERT public.whatsapp_claim_restart(other_n,other_c,false) IS NULL, 'global lease prevents simultaneous restarts across stores';
  ASSERT public.whatsapp_claim_restart(n,c,true) IS NULL, 'manual cannot overlap automated restart';
  PERFORM public.whatsapp_observe_connection(n,c,'close',false);
  SELECT phase INTO p FROM public.whatsapp_recovery WHERE instance_name=n;
  ASSERT p='recovering', 'restart-generated close cannot recurse';
  PERFORM public.whatsapp_finish_restart(n,gen_random_uuid(),true,'stale worker');
  ASSERT (SELECT lease_token=token FROM public.whatsapp_recovery WHERE instance_name=n), 'wrong lease cannot finish';
  PERFORM public.whatsapp_finish_restart(n,token,false,'first failure');
  SELECT phase,attempts INTO p,a FROM public.whatsapp_recovery WHERE instance_name=n;
  ASSERT p='retry_pending' AND a=1, 'first failure consumes one attempt';
  ASSERT public.whatsapp_claim_restart(n,c,false) IS NULL, 'global one minute cooldown';
  ASSERT public.whatsapp_claim_restart(other_n,other_c,false) IS NULL, 'global spacing applies to different stores after restart finishes';
  UPDATE public.whatsapp_recovery_gate SET next_allowed_at=now();
  second := public.whatsapp_claim_restart(n,c,false);
  ASSERT second IS NOT NULL, 'second attempt permitted';
  PERFORM public.whatsapp_finish_restart(n,second,false,'second failure');
  SELECT phase,attempts INTO p,a FROM public.whatsapp_recovery WHERE instance_name=n;
  ASSERT p='blocked' AND a=2, 'two failures trip breaker';
  UPDATE public.whatsapp_recovery_gate SET next_allowed_at=now();
  ASSERT public.whatsapp_claim_restart(n,c,false) IS NULL, 'third automatic attempt denied';
  token := public.whatsapp_claim_restart(n,c,true);
  ASSERT token IS NOT NULL, 'explicit manual retry can reset failure budget';
  PERFORM public.whatsapp_finish_restart(n,token,true,'verified connection only');
  SELECT phase,attempts,next_restart_at INTO p,a,scheduled FROM public.whatsapp_recovery WHERE instance_name=n;
  ASSERT p='ready' AND a=0 AND scheduled>now(), 'successful restart resets and reschedules';
  PERFORM public.whatsapp_observe_connection(n,c,'close',true);
  SELECT phase INTO p FROM public.whatsapp_recovery WHERE instance_name=n;
  ASSERT p='needs_qr', 'explicit logout signals QR';
  UPDATE public.whatsapp_recovery_gate SET next_allowed_at=now();
  ASSERT public.whatsapp_claim_restart(n,c,true) IS NULL, 'logout never automatically or manually restarts without QR';
  PERFORM public.whatsapp_observe_connection(n,c,'open',false);
  PERFORM public.whatsapp_observe_connection(n,c,'manual_disconnect',false);
  ASSERT public.whatsapp_claim_restart(n,c,false) IS NULL, 'operator disconnection remains stopped';
  ASSERT NOT has_function_privilege('authenticated','public.whatsapp_claim_restart(text,uuid,boolean)','EXECUTE'), 'users cannot call service restart claim';
  ASSERT NOT has_function_privilege('anon','public.whatsapp_claim_restart(text,uuid,boolean)','EXECUTE'), 'anonymous cannot call service restart claim';
  ASSERT NOT has_table_privilege('authenticated','public.whatsapp_recovery','UPDATE'), 'user cannot rewrite circuit breaker';
  ASSERT has_table_privilege('service_role','public.whatsapp_recovery','UPDATE'), 'service can persist recovery';
  RAISE NOTICE 'WhatsApp recovery: scheduling, tenant, lease, breaker and privilege assertions passed';
END $$;
DO $$
DECLARE n text; c uuid; token uuid;
BEGIN
  -- Stale socket claim (deploy/sql/20261201010000_whatsapp_stale_socket_recovery_auto.sql).
  SELECT i.instance_name,i.company_id INTO n,c FROM public.whatsapp_instances i
    JOIN public.company_modules m ON m.company_id=i.company_id AND m.module_name='whatsapp' AND m.enabled
    WHERE i.instance_name LIKE 'ct-%' LIMIT 1;
  INSERT INTO public.whatsapp_recovery(instance_name,company_id) VALUES(n,c) ON CONFLICT DO NOTHING;
  UPDATE public.whatsapp_recovery_gate SET lease_until=NULL,lease_token=NULL,next_allowed_at=now();
  UPDATE public.whatsapp_recovery SET phase='ready',attempts=0,lease_token=NULL,lease_until=NULL,last_restart_at=NULL,
    probe_failures=1,probe_failed_since=now()-interval '3 minutes',probe_last_at=now() WHERE instance_name=n;
  ASSERT public.whatsapp_claim_stale_restart(n,c) IS NULL, 'one silent probe is not evidence';
  UPDATE public.whatsapp_recovery SET probe_failures=2,probe_failed_since=now()-interval '90 seconds' WHERE instance_name=n;
  ASSERT public.whatsapp_claim_stale_restart(n,c) IS NULL, 'silence must span 2 minutes';
  UPDATE public.whatsapp_recovery SET probe_failed_since=now()-interval '3 minutes',probe_last_at=now()-interval '2 minutes' WHERE instance_name=n;
  ASSERT public.whatsapp_claim_stale_restart(n,c) IS NULL, 'latest evidence must be fresh';
  UPDATE public.whatsapp_recovery SET probe_last_at=now(),last_restart_at=now()-interval '3 hours 59 minutes' WHERE instance_name=n;
  ASSERT public.whatsapp_claim_stale_restart(n,c) IS NULL, 'no second restart within 4 hours';
  UPDATE public.whatsapp_recovery SET last_restart_at=now()-interval '4 hours 1 minute',phase='retry_pending' WHERE instance_name=n;
  ASSERT public.whatsapp_claim_stale_restart(n,c) IS NULL, 'only healthy-looking sessions use this path';
  UPDATE public.whatsapp_recovery SET phase='ready' WHERE instance_name=n;
  ASSERT public.whatsapp_claim_stale_restart(n,'00000000-0000-0000-0000-000000000000'::uuid) IS NULL, 'tenant mismatch denied';
  token := public.whatsapp_claim_stale_restart(n,c);
  ASSERT token IS NOT NULL, 'confirmed silent session claimed';
  ASSERT (SELECT phase='recovering' AND attempts=1 AND probe_failures=0 AND lease_token=token FROM public.whatsapp_recovery WHERE instance_name=n), 'claim fences the lease and clears evidence';
  ASSERT public.whatsapp_claim_restart(n,c,true) IS NULL, 'manual cannot overlap stale restart';
  PERFORM public.whatsapp_finish_restart(n,token,true,'ok');
  ASSERT (SELECT phase='ready' AND attempts=0 AND lease_token IS NULL FROM public.whatsapp_recovery WHERE instance_name=n), 'finish releases';
  UPDATE public.whatsapp_recovery SET probe_failures=3,probe_failed_since=now()-interval '10 minutes',probe_last_at=now() WHERE instance_name=n;
  UPDATE public.whatsapp_recovery_gate SET next_allowed_at=now();
  ASSERT public.whatsapp_claim_stale_restart(n,c) IS NULL, 'just-restarted session is in 4-hour cooldown';
  ASSERT NOT has_function_privilege('authenticated','public.whatsapp_claim_stale_restart(text,uuid)','EXECUTE'), 'users cannot trigger restarts';
  RAISE NOTICE 'WhatsApp stale socket claim assertions passed';
END $$;
ROLLBACK;
