-- Read-only public routing snapshot for the Bon Appetit online menu only.
-- No printer_name, customer/order data, queue writes or configuration changes.
CREATE OR REPLACE FUNCTION public.bon_appetit_menu_print_routing(_company_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  enabled boolean;
BEGIN
  IF _company_id IS DISTINCT FROM '32b71649-461d-4cb6-b26c-12390b090feb'::uuid THEN
    RAISE EXCEPTION 'Public print routing is not available for this company' USING ERRCODE = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.store_settings
    WHERE company_id = _company_id AND key = 'multi_printer_enabled' AND value = 'true'
  ) INTO enabled;

  IF NOT enabled THEN
    RETURN jsonb_build_object('enabled', false, 'stations', '[]'::jsonb,
      'mappings', '[]'::jsonb, 'subcategories', '[]'::jsonb, 'categories', '[]'::jsonb);
  END IF;

  RETURN jsonb_build_object(
    'enabled', true,
    'stations', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) ORDER BY s.created_at, s.id)
      FROM public.print_stations s WHERE s.company_id = _company_id
    ), '[]'::jsonb),
    'mappings', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('category_id', m.category_id, 'station_id', m.station_id))
      FROM public.category_print_stations m
      JOIN public.categories c ON c.id = m.category_id AND c.company_id = _company_id
      JOIN public.print_stations s ON s.id = m.station_id AND s.company_id = _company_id
      WHERE m.company_id = _company_id
    ), '[]'::jsonb),
    'subcategories', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', sc.id, 'category_id', sc.category_id,
        'print_station_id', sc.print_station_id))
      FROM public.subcategories sc WHERE sc.company_id = _company_id AND sc.active = true
    ), '[]'::jsonb),
    'categories', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name))
      FROM public.categories c WHERE c.company_id = _company_id
    ), '[]'::jsonb)
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.bon_appetit_menu_print_routing(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bon_appetit_menu_print_routing(uuid) TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.bon_appetit_menu_print_routing(uuid) IS
  'Read-only Bon Appetit online-menu routing; metadata only, no Windows printer names or private order data.';
