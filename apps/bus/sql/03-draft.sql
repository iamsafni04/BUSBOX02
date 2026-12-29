-- Lead review only. Test on development first. ROLLBACK discards this draft.
BEGIN;
SET LOCAL lock_timeout = '2s';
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
-- Trusted imports only. The lead must review route access before enabling app reads.
ROLLBACK;
