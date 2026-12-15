-- 1 impressora / 2 impressoras: opt-in per store via store_settings.multi_printer_enabled.
-- Additive and idempotent: stores without print stations keep the single-printer flow.

ALTER TABLE public.subcategories
  ADD COLUMN IF NOT EXISTS print_station_id uuid REFERENCES public.print_stations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS subcategories_print_station_id_idx
  ON public.subcategories (print_station_id) WHERE print_station_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS print_stations_company_id_idx
  ON public.print_stations (company_id, created_at);
CREATE INDEX IF NOT EXISTS category_print_stations_company_id_idx
  ON public.category_print_stations (company_id);
CREATE INDEX IF NOT EXISTS category_print_stations_station_id_idx
  ON public.category_print_stations (station_id);

-- A station can only be linked inside its own store.
CREATE OR REPLACE FUNCTION public.guard_print_station_company()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  _station uuid;
BEGIN
  IF TG_TABLE_NAME = 'subcategories' THEN
    _station := NEW.print_station_id;
  ELSE
    _station := NEW.station_id;
  END IF;

  IF _station IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.print_stations s
     WHERE s.id = _station AND s.company_id = NEW.company_id
  ) THEN
    RAISE EXCEPTION 'Estação de impressão não pertence a esta loja';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS guard_subcategory_print_station ON public.subcategories;
CREATE TRIGGER guard_subcategory_print_station
  BEFORE INSERT OR UPDATE OF print_station_id, company_id ON public.subcategories
  FOR EACH ROW EXECUTE FUNCTION public.guard_print_station_company();

DROP TRIGGER IF EXISTS guard_category_print_station ON public.category_print_stations;
CREATE TRIGGER guard_category_print_station
  BEFORE INSERT OR UPDATE ON public.category_print_stations
  FOR EACH ROW EXECUTE FUNCTION public.guard_print_station_company();

-- Access rules: the previous policies compared the row with itself, so any signed-in
-- user could change another store's stations. Writes are now limited to the store.
DROP POLICY IF EXISTS "Users can manage their company print stations" ON public.print_stations;
DROP POLICY IF EXISTS "Print stations readable by signed-in users" ON public.print_stations;
DROP POLICY IF EXISTS "Print stations created by store users" ON public.print_stations;
DROP POLICY IF EXISTS "Print stations updated by store users" ON public.print_stations;
DROP POLICY IF EXISTS "Print stations deleted by store users" ON public.print_stations;

CREATE POLICY "Print stations readable by signed-in users"
  ON public.print_stations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Print stations created by store users"
  ON public.print_stations FOR INSERT TO authenticated
  WITH CHECK (public.user_belongs_to_company((select auth.uid()), company_id)
              OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));
CREATE POLICY "Print stations updated by store users"
  ON public.print_stations FOR UPDATE TO authenticated
  USING (public.user_belongs_to_company((select auth.uid()), company_id)
         OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)))
  WITH CHECK (public.user_belongs_to_company((select auth.uid()), company_id)
              OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));
CREATE POLICY "Print stations deleted by store users"
  ON public.print_stations FOR DELETE TO authenticated
  USING (public.user_belongs_to_company((select auth.uid()), company_id)
         OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

DROP POLICY IF EXISTS "Users can manage their company category print stations" ON public.category_print_stations;
DROP POLICY IF EXISTS "Category print routing readable by signed-in users" ON public.category_print_stations;
DROP POLICY IF EXISTS "Category print routing readable by the public menu" ON public.category_print_stations;
DROP POLICY IF EXISTS "Category print routing created by store users" ON public.category_print_stations;
DROP POLICY IF EXISTS "Category print routing updated by store users" ON public.category_print_stations;
DROP POLICY IF EXISTS "Category print routing deleted by store users" ON public.category_print_stations;

GRANT SELECT ON public.category_print_stations TO anon;

CREATE POLICY "Category print routing readable by signed-in users"
  ON public.category_print_stations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Category print routing readable by the public menu"
  ON public.category_print_stations FOR SELECT TO anon USING (true);
CREATE POLICY "Category print routing created by store users"
  ON public.category_print_stations FOR INSERT TO authenticated
  WITH CHECK (public.user_belongs_to_company((select auth.uid()), company_id)
              OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));
CREATE POLICY "Category print routing updated by store users"
  ON public.category_print_stations FOR UPDATE TO authenticated
  USING (public.user_belongs_to_company((select auth.uid()), company_id)
         OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)))
  WITH CHECK (public.user_belongs_to_company((select auth.uid()), company_id)
              OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));
CREATE POLICY "Category print routing deleted by store users"
  ON public.category_print_stations FOR DELETE TO authenticated
  USING (public.user_belongs_to_company((select auth.uid()), company_id)
         OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

-- Stores that already use stations stay exactly as they are (2 impressoras).
INSERT INTO public.store_settings (company_id, key, value)
SELECT DISTINCT s.company_id, 'multi_printer_enabled', 'true'
  FROM public.print_stations s
 WHERE NOT EXISTS (
   SELECT 1 FROM public.store_settings x
    WHERE x.company_id = s.company_id AND x.key = 'multi_printer_enabled'
 );
