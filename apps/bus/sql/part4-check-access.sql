-- Read only. No profile or passenger data.
SELECT c.relname AS table_name, c.relrowsecurity AS rls,
 has_table_privilege('authenticated',c.oid,'SELECT') AS app_read,
 has_table_privilege('anon',c.oid,'SELECT') AS public_read,
 (SELECT string_agg(pg_get_constraintdef(k.oid), ' | ' ORDER BY k.conname)
  FROM pg_constraint k WHERE k.conrelid=c.oid AND k.contype IN ('p','f','u','c')) AS constraints,
 (SELECT jsonb_agg(jsonb_build_array(p.policyname,p.cmd,p.roles,p.permissive,p.qual,p.with_check))
  FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=c.relname) AS policies,
 CASE WHEN c.relname='profiles' THEN enum_range(NULL::public.busbox_role)::text END AS roles,
 (SELECT string_agg(a.attname::text,', ') FROM pg_attribute a WHERE a.attrelid=c.oid
  AND a.attnum>0 AND NOT a.attisdropped AND has_column_privilege('authenticated',c.oid,a.attnum,'UPDATE')) AS writable_columns
FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relname IN
 ('profiles','bus_operators','buses','routes','route_stops','trip_assignments','trips',
 'parcel_legs','trip_locations','breakdown_reports','bus_timetable_entries','bus_depots','bus_staff')
ORDER BY c.relname;
