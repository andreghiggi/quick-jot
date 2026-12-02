-- Company business segment (food / floricultura / varejo), stored in company_modules.
-- Additive: no existing company is changed; rules only act on the varejo/floricultura/mercado rows.

CREATE OR REPLACE FUNCTION public.enforce_company_profile_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.module_name NOT IN ('varejo', 'floricultura', 'mercado') THEN
    RETURN NEW;
  END IF;

  IF COALESCE(NEW.enabled, false) THEN
    IF NEW.module_name IN ('varejo', 'floricultura') AND EXISTS (
      SELECT 1 FROM public.company_modules m
       WHERE m.company_id = NEW.company_id AND m.enabled
         AND m.module_name = CASE NEW.module_name WHEN 'varejo' THEN 'floricultura' ELSE 'varejo' END
    ) THEN
      RAISE EXCEPTION 'Os perfis Varejo e Floricultura não podem ficar ativos na mesma empresa'
        USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.module_name = 'varejo' AND NOT EXISTS (
      SELECT 1 FROM public.company_modules m
       WHERE m.company_id = NEW.company_id AND m.module_name = 'mercado' AND m.enabled
    ) THEN
      RAISE EXCEPTION 'O perfil Varejo exige o Frente de Caixa ativo'
        USING ERRCODE = 'check_violation';
    END IF;
  ELSIF NEW.module_name = 'mercado' AND EXISTS (
    SELECT 1 FROM public.company_modules m
     WHERE m.company_id = NEW.company_id AND m.module_name = 'varejo' AND m.enabled
  ) THEN
    RAISE EXCEPTION 'O Frente de Caixa não pode ser desligado em uma empresa do perfil Varejo'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_enforce_company_profile_rules ON public.company_modules;
CREATE TRIGGER trg_enforce_company_profile_rules
BEFORE INSERT OR UPDATE ON public.company_modules
FOR EACH ROW EXECUTE FUNCTION public.enforce_company_profile_rules();

-- Sets every module the segment implies in one transaction.
-- Only a super admin or the reseller that owns the company may call it.
CREATE OR REPLACE FUNCTION public.set_company_segment(_company_id uuid, _segment text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _reseller uuid;
  _was_retail boolean;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;
  IF _segment IS NULL OR _segment NOT IN ('food', 'floricultura', 'varejo') THEN
    RAISE EXCEPTION 'Tipo de negócio inválido' USING ERRCODE = '22023';
  END IF;

  SELECT c.reseller_id INTO _reseller FROM public.companies c WHERE c.id = _company_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Empresa não encontrada' USING ERRCODE = 'P0002';
  END IF;
  IF NOT (public.has_role(_uid, 'super_admin'::public.app_role)
          OR (_reseller IS NOT NULL AND _reseller = public.get_reseller_id(_uid))) THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.company_modules
     WHERE company_id = _company_id AND module_name = 'varejo' AND enabled
  ) INTO _was_retail;

  IF _segment = 'varejo' THEN
    UPDATE public.company_modules SET enabled = false
     WHERE company_id = _company_id AND enabled
       AND module_name IN ('floricultura', 'pdv', 'pdv_v1', 'pdv_v2', 'mesas', 'cardapio_mesa');
    INSERT INTO public.company_modules (company_id, module_name, enabled)
    VALUES (_company_id, 'cardapio', false)
    ON CONFLICT (company_id, module_name) DO UPDATE SET enabled = false;
    INSERT INTO public.company_modules (company_id, module_name, enabled)
    VALUES (_company_id, 'mercado', true)
    ON CONFLICT (company_id, module_name) DO UPDATE SET enabled = true;
    INSERT INTO public.company_modules (company_id, module_name, enabled)
    VALUES (_company_id, 'varejo', true)
    ON CONFLICT (company_id, module_name) DO UPDATE SET enabled = true;
  ELSE
    UPDATE public.company_modules SET enabled = false
     WHERE company_id = _company_id AND enabled AND module_name = 'varejo';
    -- Leaving Varejo gives the online menu back, since Varejo had switched it off.
    IF _was_retail THEN
      INSERT INTO public.company_modules (company_id, module_name, enabled)
      VALUES (_company_id, 'cardapio', true)
      ON CONFLICT (company_id, module_name) DO UPDATE SET enabled = true;
    END IF;
    IF _segment = 'floricultura' THEN
      UPDATE public.company_modules SET enabled = false
       WHERE company_id = _company_id AND enabled AND module_name IN ('mesas', 'cardapio_mesa');
      INSERT INTO public.company_modules (company_id, module_name, enabled)
      VALUES (_company_id, 'floricultura', true)
      ON CONFLICT (company_id, module_name) DO UPDATE SET enabled = true;
    ELSE
      UPDATE public.company_modules SET enabled = false
       WHERE company_id = _company_id AND enabled AND module_name = 'floricultura';
    END IF;
  END IF;

  RETURN _segment;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.set_company_segment(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_company_segment(uuid, text) TO authenticated, service_role;
