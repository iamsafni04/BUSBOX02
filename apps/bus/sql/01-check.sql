-- Run this first. Only schema metadata is returned, never personal records.
WITH expected(name) AS (
  VALUES ('profiles'), ('hubs'), ('buses'), ('routes'), ('route_stops'),
         ('trips'), ('trip_assignments'), ('trip_locations'), ('breakdown_reports'),
         ('bus_timetable_entries')
)
SELECT e.name AS table_name, c.oid IS NOT NULL AS present,
       c.relrowsecurity AS rls_enabled,
       has_table_privilege('authenticated', c.oid, 'SELECT') AS app_select,
       has_table_privilege('authenticated', c.oid, 'INSERT') AS app_insert,
       (SELECT string_agg(a.attname || ' ' || format_type(a.atttypid,a.atttypmod)
         || CASE WHEN a.attnotnull THEN ' NOT NULL' ELSE '' END, ', ' ORDER BY a.attnum)
        FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped) AS columns,
       (SELECT string_agg(pg_get_constraintdef(k.oid), ' | ' ORDER BY k.conname)
        FROM pg_constraint k WHERE k.conrelid=c.oid) AS constraints,
       (SELECT string_agg(p.policyname || ' ' || p.cmd, ', ' ORDER BY p.policyname)
        FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=e.name) AS policies
FROM expected e LEFT JOIN pg_class c ON c.relnamespace='public'::regnamespace
  AND c.relname=e.name AND c.relkind IN ('r','p')
ORDER BY e.name;
