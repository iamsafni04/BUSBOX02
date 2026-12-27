-- Bus Management | Atheef | One-time migration for lead review and staging.
-- Supersedes 03-draft.sql. Run the entire file. COMMIT persists changes.
-- Existing public reads stay intact. New buses will also be publicly readable.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL search_path = pg_catalog, public;

-- Stop if the expected RLS protections or operator role are missing.
DO $guard$
BEGIN
  PERFORM 'BUS_OPERATOR'::public.busbox_role;
  IF (SELECT count(*) FROM pg_class
      WHERE relnamespace = 'public'::regnamespace AND relkind='r'
      AND relname IN ('profiles','routes','route_stops','buses')
      AND relrowsecurity) <> 4 THEN
    RAISE EXCEPTION 'Check shared tables and RLS before applying this migration';
  END IF;
END $guard$;

-- One entry per direction, weekday and departure. ISO Monday=1, Sunday=7.
-- Route ownership stays in routes. Dated departures remain in trips.
CREATE TABLE public.bus_timetable_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES public.routes(id),
  route_number text NOT NULL CHECK (btrim(route_number) <> ''),
  service_day smallint NOT NULL CHECK (service_day BETWEEN 1 AND 7),
  departure_local time NOT NULL,
  arrival_local time NOT NULL,
  arrival_day_offset smallint NOT NULL DEFAULT 0 CHECK (arrival_day_offset IN (0,1)),
  valid_from date NOT NULL,
  valid_until date,
  source_url text NOT NULL CHECK (source_url LIKE 'https://%'),
  verified_at timestamptz NOT NULL,
  CHECK (valid_until IS NULL OR valid_until >= valid_from),
  CHECK (arrival_day_offset = 1 OR arrival_local > departure_local),
  UNIQUE (route_id, route_number, service_day, departure_local, valid_from)
);
ALTER TABLE public.bus_timetable_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bus_timetable_entries FROM PUBLIC, anon, authenticated;

-- Each direction uses its own route. Times are local to Asia/Colombo.
-- Only the lead imports verified timetable rows. Operators can read their own.

GRANT SELECT ON public.routes TO authenticated;
CREATE POLICY bus_operator_read_routes ON public.routes
  FOR SELECT TO authenticated USING (operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  ));

GRANT INSERT (operator_id, name), UPDATE (name)
  ON public.routes TO authenticated;
CREATE POLICY bus_operator_insert_routes ON public.routes
  FOR INSERT TO authenticated WITH CHECK (operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  ));
CREATE POLICY bus_operator_update_routes ON public.routes
  FOR UPDATE TO authenticated USING (operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  ))
  WITH CHECK (operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  ));

GRANT INSERT (operator_id, plate_number, parcel_capacity), UPDATE (parcel_capacity)
  ON public.buses TO authenticated;
CREATE POLICY bus_operator_insert_buses ON public.buses
  FOR INSERT TO authenticated WITH CHECK (operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  ));
CREATE POLICY bus_operator_update_buses ON public.buses
  FOR UPDATE TO authenticated USING (operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  ))
  WITH CHECK (operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  ));

GRANT SELECT ON public.route_stops TO authenticated;
CREATE POLICY bus_operator_read_route_stops ON public.route_stops
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.routes r WHERE r.id = route_stops.route_id
      AND r.operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  )
  ));

GRANT INSERT (route_id, position, hub_id, roadside_name), UPDATE (position, hub_id, roadside_name)
  ON public.route_stops TO authenticated;
CREATE POLICY bus_operator_insert_route_stops ON public.route_stops
  FOR INSERT TO authenticated WITH CHECK (EXISTS (
    SELECT 1 FROM public.routes r WHERE r.id = route_stops.route_id
      AND r.operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  )
  ));
CREATE POLICY bus_operator_update_route_stops ON public.route_stops
  FOR UPDATE TO authenticated USING (EXISTS (
    SELECT 1 FROM public.routes r WHERE r.id = route_stops.route_id
      AND r.operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  )
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.routes r WHERE r.id = route_stops.route_id
      AND r.operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  )
  ));

GRANT SELECT ON public.bus_timetable_entries TO authenticated;
CREATE POLICY bus_operator_read_bus_timetable_entries ON public.bus_timetable_entries
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.routes r WHERE r.id = bus_timetable_entries.route_id
      AND r.operator_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid())
      AND p.role = 'BUS_OPERATOR' AND p.active
      AND EXISTS (SELECT FROM public.bus_operators bo WHERE bo.profile_id=p.id AND bo.approval_status='APPROVED')
  )
  ));

-- Dispatch, GPS, breakdowns and profile provisioning remain with the shared workflows.
COMMIT;
