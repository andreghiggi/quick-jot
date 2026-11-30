-- Correct only missing model-55 numbers from already persisted fiscal keys.
-- No emission, series allocation, external_id, status, key or protocol changes.
UPDATE public.nfe_records
SET numero = (substring(chave_acesso FROM 26 FOR 9)::bigint)::text
WHERE (numero IS NULL OR btrim(numero) = '' OR btrim(numero) = '0')
  AND status IN ('autorizada', 'cancelada')
  AND chave_acesso ~ '^[0-9]{44}$'
  AND substring(chave_acesso FROM 21 FOR 2) = '55'
  AND substring(chave_acesso FROM 26 FOR 9) <> '000000000';