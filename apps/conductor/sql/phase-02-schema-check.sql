-- Read-only BusBox schema inventory. Run the whole statement in Supabase SQL Editor.
-- A name not found in public may be implemented by another table, schema or API.
WITH expected(name) AS (
  VALUES ('profiles'), ('hubs'), ('buses'), ('routes'), ('route_stops'),
         ('trips'), ('trip_assignments'), ('orders'), ('payment_attempts'),
         ('parcels'), ('parcel_legs'), ('handling_events'), ('hub_receipts'),
         ('delivery_verifications'), ('commissions'), ('penalties'), ('exceptions'),
         ('breakdown_reports'), ('complaints'), ('notifications'), ('trip_locations')
), objects AS (
  SELECT c.oid, c.relname::text AS name, c.relkind, c.relrowsecurity
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m','f')
)
SELECT name AS object_name,
       CASE WHEN o.oid IS NULL THEN 'Not found in public'
            WHEN o.relkind IN ('v','m') THEN 'View'
            ELSE 'Table' END AS object_type,
       e.name IS NOT NULL AS proposed_for_conductor,
       CASE WHEN o.relkind IN ('r','p') THEN o.relrowsecurity END AS rls_enabled,
       (SELECT string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod)
                || CASE WHEN a.attnotnull THEN ' NOT NULL' ELSE '' END,
                ', ' ORDER BY a.attnum)
        FROM pg_attribute a
        WHERE a.attrelid = o.oid AND a.attnum > 0 AND NOT a.attisdropped) AS columns_and_types,
       (SELECT string_agg(pg_get_constraintdef(k.oid), '; ' ORDER BY k.conname)
        FROM pg_constraint k
        WHERE k.conrelid = o.oid AND k.contype IN ('p','f','u')) AS keys_and_references,
       (SELECT jsonb_agg(jsonb_build_object('policy', p.policyname, 'roles', p.roles,
                'command', p.cmd, 'mode', p.permissive, 'using', p.qual,
                'check', p.with_check) ORDER BY p.policyname)
        FROM pg_policies p
        WHERE p.schemaname = 'public' AND p.tablename = o.name) AS access_policies
FROM expected e FULL JOIN objects o USING (name)
ORDER BY object_name;
