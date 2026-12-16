-- Read-only public routing snapshot for the online menus and table QR for any enabled company.
-- No printer_name, customer/order data, queue writes or configuration changes.
CREATE OR REPLACE FUNCTION public.get_menu_print_routing(_company_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  enabled boolean;
BEGIN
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
      FROM public.subcategories sc WHERE sc.company_id = _company_id
    ), '[]'::jsonb),
    'categories', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name))
      FROM public.categories c WHERE c.company_id = _company_id
    ), '[]'::jsonb)
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.get_menu_print_routing(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_menu_print_routing(uuid) TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.get_menu_print_routing(uuid) IS
  'Read-only company-scoped routing for public menus and table QR; opt-in metadata only, no Windows printer names or private order data.';
