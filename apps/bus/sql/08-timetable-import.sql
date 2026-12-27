-- Lead-only import template for an officially verified service. No inferred validity dates.
BEGIN;
DO $import$
DECLARE
  v_operator uuid := NULL;
  v_route uuid := NULL;
  v_number text := NULL;
  v_days smallint[] := NULL; -- e.g. ARRAY[1,2,3,4,5] (Mon-Fri)
  v_departure time := NULL;
  v_arrival time := NULL;
  v_next_day smallint := 0;
  v_from date := NULL;
  v_until date := NULL;
  v_source text := NULL;
BEGIN
  IF NOT EXISTS(SELECT FROM public.routes r JOIN public.bus_depots d ON d.operator_id=r.operator_id
      JOIN public.profiles p ON p.id=d.operator_id WHERE r.id=v_route AND r.operator_id=v_operator
      AND p.active AND p.role='BUS_OPERATOR')
    OR coalesce(cardinality(v_days),0)=0 OR v_from IS NULL OR v_source IS NULL
    OR v_departure IS NULL OR v_arrival IS NULL OR v_number IS NULL
    THEN RAISE EXCEPTION 'Complete and verify the timetable fields before import'; END IF;
  LOCK TABLE public.bus_timetable_entries IN SHARE ROW EXCLUSIVE MODE;
  IF EXISTS(SELECT FROM public.bus_timetable_entries WHERE route_id=v_route AND route_number=v_number
    AND service_day=ANY(v_days) AND departure_local=v_departure
    AND daterange(valid_from,valid_until,'[]') && daterange(v_from,v_until,'[]'))
    THEN RAISE EXCEPTION 'Overlapping timetable entries'; END IF;
  INSERT INTO public.bus_timetable_entries(route_id,route_number,service_day,departure_local,
    arrival_local,arrival_day_offset,valid_from,valid_until,source_url,verified_at)
  SELECT v_route,v_number,day_number,v_departure,v_arrival,v_next_day,v_from,v_until,v_source,now()
    FROM unnest(v_days) AS days(day_number);
END $import$;
COMMIT;
