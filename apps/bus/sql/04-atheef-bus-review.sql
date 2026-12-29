-- Bus Management | Atheef | Read-only review for the shared BusBox project
-- Proposal: reuse routes and trips. Store recurring SLTB times separately.
-- Verify routes.id is UUID and check for existing timetable columns first.
-- Review profile role/active writes before trusting either field in operator policies.
WITH target(name) AS (
  VALUES ('profiles'), ('buses'), ('routes'), ('route_stops'), ('trips'),
         ('trip_assignments'), ('trip_locations'), ('breakdown_reports'),
         ('bus_timetable_entries')
)
SELECT t.name AS table_name, c.oid IS NOT NULL AS present,
       c.relrowsecurity AS rls_enabled,
       has_table_privilege('anon', c.oid, 'SELECT') AS anon_select,
       has_table_privilege('authenticated', c.oid, 'SELECT') AS app_select,
       has_table_privilege('authenticated', c.oid, 'INSERT') AS app_insert,
       has_table_privilege('authenticated', c.oid, 'UPDATE') AS app_update,
       (SELECT string_agg(a.attname || ' ' || format_type(a.atttypid,a.atttypmod),
                          ', ' ORDER BY a.attnum)
          FROM pg_attribute a
         WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped) AS columns,
       (SELECT string_agg(a.attname || ' insert=' ||
                 has_column_privilege('authenticated',c.oid,a.attnum,'INSERT')::text ||
                 ' update=' ||
                 has_column_privilege('authenticated',c.oid,a.attnum,'UPDATE')::text,
                 ', ' ORDER BY a.attnum)
          FROM pg_attribute a
         WHERE a.attrelid=c.oid AND t.name='profiles'
           AND a.attname IN ('role','active') AND NOT a.attisdropped) AS staff_field_grants,
       (SELECT jsonb_agg(jsonb_build_object(
          'name',p.policyname,'roles',p.roles,'action',p.cmd,
          'mode',p.permissive,'using',p.qual,'check',p.with_check
        ) ORDER BY p.policyname)
          FROM pg_policies p
         WHERE p.schemaname='public' AND p.tablename=t.name) AS policies
FROM target t LEFT JOIN pg_class c
  ON c.relnamespace='public'::regnamespace AND c.relname=t.name
 AND c.relkind IN ('r','p')
ORDER BY t.name;
