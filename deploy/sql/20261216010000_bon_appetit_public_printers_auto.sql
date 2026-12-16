-- Bon Appetit pilot: public menu may read stations to route production/receipt.
-- Idempotent; preserves existing public-reader and authenticated-write policies.
-- Does not change stations, queue jobs, printer configuration or other stores.
GRANT SELECT (id, name, company_id, created_at) ON public.print_stations TO anon;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename = 'print_stations'
       AND policyname = 'Bon Appetit public menu reads stations'
  ) THEN
    CREATE POLICY "Bon Appetit public menu reads stations"
      ON public.print_stations FOR SELECT TO anon
      USING (company_id = '32b71649-461d-4cb6-b26c-12390b090feb'::uuid);
  END IF;
END;
$migration$;