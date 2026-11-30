-- Run only in the disposable database created by test-nfe-number.sh.
CREATE TABLE public.nfe_records (
  id text PRIMARY KEY, company_id text, numero text, chave_acesso text,
  status text, serie text DEFAULT '2', external_id text DEFAULT 'retained',
  protocolo text DEFAULT 'retained-protocol'
);
INSERT INTO public.nfe_records (id, company_id, numero, chave_acesso, status) VALUES
('missing', 'company-a', NULL, '35261112345678000199550020000000421123456780', 'autorizada'),
('blank', 'company-b', ' ', '35261112345678000199550020000000421123456780', 'cancelada'),
('zero', 'company-a', '0', '35261112345678000199550020000000421123456780', 'autorizada'),
('preserved', 'company-a', '73', '35261112345678000199550020000000421123456780', 'autorizada'),
('pending', 'company-a', NULL, '35261112345678000199550020000000421123456780', 'pendente'),
('wrong-model', 'company-a', NULL, '35261112345678000199650020000000421123456780', 'autorizada'),
('malformed', 'company-a', NULL, 'invalid-key', 'autorizada'),
('no-key', 'company-a', NULL, NULL, 'autorizada'),
('zero-key', 'company-a', NULL, '35261112345678000199550020000000001123456780', 'autorizada');
CREATE TEMP TABLE original AS SELECT * FROM public.nfe_records;
\ir ../../deploy/sql/2026-11-30_nfe_official_number_auto.sql
DO $$ BEGIN
  IF (SELECT count(*) FROM public.nfe_records WHERE numero = '42') <> 3 THEN
    RAISE EXCEPTION 'Expected exactly three repaired records with official number 42';
  END IF;
  IF (SELECT numero FROM public.nfe_records WHERE id = 'preserved') <> '73' THEN
    RAISE EXCEPTION 'Existing official number must remain 73';
  END IF;
  IF EXISTS (SELECT 1 FROM public.nfe_records WHERE id IN ('pending','wrong-model','malformed','no-key','zero-key') AND numero IS NOT NULL) THEN
    RAISE EXCEPTION 'Ineligible records must remain unchanged';
  END IF;
  IF EXISTS (SELECT 1 FROM public.nfe_records n JOIN original o USING(id)
    WHERE (n.company_id,n.chave_acesso,n.status,n.serie,n.external_id,n.protocolo)
      IS DISTINCT FROM (o.company_id,o.chave_acesso,o.status,o.serie,o.external_id,o.protocolo)) THEN
    RAISE EXCEPTION 'Fiscal identity and company must remain unchanged';
  END IF;
END $$;
CREATE TEMP TABLE repaired AS SELECT * FROM public.nfe_records;
\ir ../../deploy/sql/2026-11-30_nfe_official_number_auto.sql
DO $$ BEGIN
  IF EXISTS ((SELECT * FROM public.nfe_records EXCEPT SELECT * FROM repaired)
    UNION ALL (SELECT * FROM repaired EXCEPT SELECT * FROM public.nfe_records)) THEN
    RAISE EXCEPTION 'Repair must be idempotent';
  END IF;
END $$;