-- Atheef | Apply once after 05 in staging. Review the shared public reads first.
-- All writes are tied to the signed-in operator. No new grants on shared tables.
BEGIN;
SET LOCAL lock_timeout = '3s';
-- One designated operator per depot. Existing parcel hubs remain separate.
CREATE TABLE public.bus_depots (
  operator_id uuid PRIMARY KEY REFERENCES public.profiles(id),
  code text UNIQUE NOT NULL CHECK (trim(code)<>''),
  name text NOT NULL CHECK (trim(name)<>'')
);
CREATE TABLE public.bus_depot_conductors (
  operator_id uuid REFERENCES public.bus_depots(operator_id),
  conductor_id uuid REFERENCES public.profiles(id),
  PRIMARY KEY (operator_id, conductor_id)
);
ALTER TABLE public.bus_depots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bus_depot_conductors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bus_depots,public.bus_depot_conductors FROM PUBLIC,anon,authenticated;

-- Admin reporting stays read-only. No changes to the admin portal or its grants.
CREATE FUNCTION public.bus_admin_overview() RETURNS TABLE (
  depot_code text,depot_name text,operator_name text,buses bigint,conductors bigint,assignments bigint
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT d.code,d.name,p.display_name,
    (SELECT count(*) FROM public.buses b WHERE b.operator_id=d.operator_id),
    (SELECT count(*) FROM public.bus_depot_conductors c WHERE c.operator_id=d.operator_id),
    (SELECT count(*) FROM public.trip_assignments a JOIN public.buses b ON b.id=a.bus_id WHERE b.operator_id=d.operator_id)
  FROM public.bus_depots d JOIN public.profiles p ON p.id=d.operator_id
  WHERE EXISTS (SELECT FROM public.profiles WHERE id=auth.uid() AND active AND role='ADMIN')
  ORDER BY d.name
$$;
REVOKE ALL ON FUNCTION public.bus_admin_overview() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bus_admin_overview() TO authenticated;
CREATE TABLE public.bus_workshop (
  bus_id uuid PRIMARY KEY REFERENCES public.buses(id),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 1 AND 240),
  opened_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.bus_workshop ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bus_workshop FROM PUBLIC, anon, authenticated;

-- Return the current operator's vehicles, work orders, assignments and latest phone fixes.
-- Only active registered conductors are selectable. Never expose phone numbers or emails.
CREATE FUNCTION public.bus_operations() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid(); operator_name text;
BEGIN
  SELECT display_name INTO operator_name FROM public.profiles
    WHERE id=me AND active AND role='BUS_OPERATOR'
      AND EXISTS (SELECT FROM public.bus_operators WHERE profile_id=me AND approval_status='APPROVED');
  IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
  RETURN jsonb_build_object(
    'operator',operator_name,
    'depot',(SELECT name FROM public.bus_depots WHERE operator_id=me),
    'conductors',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name) ORDER BY p.display_name)
      FROM public.profiles p JOIN public.bus_depot_conductors c ON c.conductor_id=p.id
      WHERE c.operator_id=me AND p.active AND p.role='CONDUCTOR'),'[]'),
    'fleet',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',b.id,'plate',b.plate_number,
      'capacity',b.parcel_capacity,'reason',w.reason) ORDER BY b.plate_number)
      FROM public.buses b LEFT JOIN public.bus_workshop w ON w.bus_id=b.id WHERE b.operator_id=me),'[]'),
    'trips',COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'id',t.id,'number',t.trip_number,'route',r.name,'plate',b.plate_number,
      'conductor_id',p.id,'conductor',p.display_name,'departure',t.departure_at,'arrival',t.arrival_at,
      'status',t.status,'gps',to_jsonb(g),'incident',to_jsonb(i)) ORDER BY t.departure_at)
      FROM public.trips t JOIN public.routes r ON r.id=t.route_id
      JOIN public.trip_assignments a ON a.trip_id=t.id JOIN public.buses b ON b.id=a.bus_id
      JOIN public.profiles p ON p.id=a.conductor_id
      LEFT JOIN LATERAL (SELECT recorded_at,latitude,longitude,heading_deg
        FROM public.trip_locations WHERE trip_id=t.id AND recorded_at<=now()
        ORDER BY recorded_at DESC LIMIT 1) g ON true
      LEFT JOIN LATERAL (SELECT location,description FROM public.breakdown_reports
        WHERE trip_id=t.id AND resolved_at IS NULL ORDER BY created_at DESC LIMIT 1) i ON true
      WHERE r.operator_id=me AND b.operator_id=me
        AND (t.arrival_at>now()-interval '7 days' OR t.status IN ('ON_ROUTE','BREAKDOWN','AT_HUB') OR i.location IS NOT NULL)),'[]')
  );
END $$;

-- Lock bus then conductor so two operators cannot book the same resource at once.
CREATE FUNCTION public.bus_assign(p_bus uuid,p_route uuid,p_conductor uuid,
  p_departure timestamptz,p_arrival timestamptz) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid(); new_trip uuid := gen_random_uuid();
BEGIN
  IF NOT EXISTS(SELECT FROM public.profiles WHERE id=me AND role='BUS_OPERATOR' AND active)
    OR NOT EXISTS(SELECT FROM public.bus_operators WHERE profile_id=me AND approval_status='APPROVED')
    OR NOT EXISTS(SELECT FROM public.routes WHERE id=p_route AND operator_id=me)
    THEN RAISE insufficient_privilege; END IF;
  IF p_departure IS NULL OR p_arrival IS NULL OR NOT isfinite(p_arrival)
    OR p_departure < now() OR p_arrival<=p_departure THEN
    RAISE EXCEPTION 'Invalid trip times' USING ERRCODE='22023';
  END IF;
  PERFORM 1 FROM public.buses WHERE id=p_bus AND operator_id=me FOR UPDATE;
  IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
  PERFORM 1 FROM public.profiles p JOIN public.bus_depot_conductors c ON c.conductor_id=p.id
    WHERE p.id=p_conductor AND c.operator_id=me AND p.active AND p.role='CONDUCTOR' FOR UPDATE OF p,c;
  IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
  IF EXISTS(SELECT FROM public.bus_workshop WHERE bus_id=p_bus)
    OR EXISTS(SELECT FROM public.trip_assignments a JOIN public.trips t ON t.id=a.trip_id
      WHERE (a.bus_id=p_bus OR a.conductor_id=p_conductor)
        AND t.status NOT IN ('CANCELLED','COMPLETED')
        AND (t.status='BREAKDOWN' OR (t.departure_at<p_arrival AND t.arrival_at>p_departure)))
    THEN RAISE EXCEPTION 'Trip conflict or vehicle unavailable' USING ERRCODE='23505'; END IF;
  INSERT INTO public.trips(id,trip_number,route_id,departure_at,arrival_at)
    VALUES(new_trip,'BB-'||upper(left(new_trip::text,8)),p_route,p_departure,p_arrival);
  INSERT INTO public.trip_assignments(trip_id,bus_id,conductor_id)
    VALUES(new_trip,p_bus,p_conductor);
  RETURN new_trip;
END $$;

-- Block new assignments in workshop. Existing bookings must be addressed first.
CREATE FUNCTION public.bus_maintenance(p_bus uuid,p_reason text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM 1 FROM public.buses b JOIN public.profiles p ON p.id=b.operator_id
    WHERE b.id=p_bus AND p.id=auth.uid() AND p.active AND p.role='BUS_OPERATOR'
    AND EXISTS(SELECT FROM public.bus_operators WHERE profile_id=p.id AND approval_status='APPROVED') FOR UPDATE OF b;
  IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
  IF p_reason IS NULL THEN
    DELETE FROM public.bus_workshop WHERE bus_id=p_bus;
  ELSE
    IF EXISTS(SELECT FROM public.trip_assignments a JOIN public.trips t ON t.id=a.trip_id
      WHERE a.bus_id=p_bus AND (t.status IN ('ON_ROUTE','AT_HUB') OR
        (t.status='SCHEDULED' AND t.arrival_at>now()))) THEN
      RAISE EXCEPTION 'Trip conflict' USING ERRCODE='23505';
    END IF;
    INSERT INTO public.bus_workshop(bus_id,reason) VALUES(p_bus,trim(p_reason));
  END IF;
  RETURN true;
END $$;

-- Only future scheduled trips without a parcel or location record can be cancelled.
CREATE FUNCTION public.bus_cancel(p_trip uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM 1 FROM public.trips t JOIN public.routes r ON r.id=t.route_id
    JOIN public.trip_assignments a ON a.trip_id=t.id JOIN public.buses b ON b.id=a.bus_id
    JOIN public.profiles p ON p.id=r.operator_id
    WHERE t.id=p_trip AND p.id=auth.uid() AND b.operator_id=p.id AND p.active
    AND EXISTS(SELECT FROM public.bus_operators WHERE profile_id=p.id AND approval_status='APPROVED')
    AND p.role='BUS_OPERATOR' AND t.status='SCHEDULED' AND t.departure_at>now() FOR UPDATE OF t;
  IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
  IF EXISTS(SELECT FROM public.parcel_legs WHERE trip_id=p_trip)
    OR EXISTS(SELECT FROM public.trip_locations WHERE trip_id=p_trip) THEN
    RAISE EXCEPTION 'Linked trip' USING ERRCODE='23503'; END IF;
  UPDATE public.trips SET status='CANCELLED' WHERE id=p_trip;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.bus_operations(), public.bus_assign(uuid,uuid,uuid,timestamptz,timestamptz),
  public.bus_maintenance(uuid,text), public.bus_cancel(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bus_operations(), public.bus_assign(uuid,uuid,uuid,timestamptz,timestamptz),
  public.bus_maintenance(uuid,text), public.bus_cancel(uuid) TO authenticated;
COMMIT;
