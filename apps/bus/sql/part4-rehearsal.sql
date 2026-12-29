-- BusBox staging rehearsal. Run the complete file in one operation.
-- Creates temporary changes within a transaction and rolls them back.
BEGIN;
SET LOCAL statement_timeout='15s';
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
SET LOCAL lock_timeout = '3s';
DO $$ BEGIN
 IF to_regprocedure('public.bus_assign(uuid,uuid,uuid,timestamptz,timestamptz)') IS NOT NULL THEN
   RAISE EXCEPTION 'Earlier dispatch version detected. Review existing grants and migrate separately.';
 END IF;
END $$;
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
-- Optional approved route endpoints prevent misrouting when a route has a fixed depot.
CREATE TABLE public.bus_route_targets (
 route_id uuid PRIMARY KEY REFERENCES public.routes(id),
 destination_id uuid NOT NULL REFERENCES public.bus_depots(operator_id)
);
ALTER TABLE public.bus_route_targets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bus_route_targets FROM PUBLIC,anon,authenticated;

-- Home registration stays unchanged. Only the receiving operator can accept a bus.
CREATE TABLE public.bus_station (
 bus_id uuid PRIMARY KEY REFERENCES public.buses(id),
 operator_id uuid NOT NULL REFERENCES public.bus_depots(operator_id)
);
CREATE TABLE public.bus_transfers (
 trip_id uuid PRIMARY KEY REFERENCES public.trips(id),
 bus_id uuid NOT NULL REFERENCES public.buses(id),
 source_id uuid NOT NULL REFERENCES public.bus_depots(operator_id),
 destination_id uuid NOT NULL REFERENCES public.bus_depots(operator_id),
 departed_at timestamptz, received_at timestamptz, cancelled_at timestamptz
);
CREATE UNIQUE INDEX bus_one_transfer ON public.bus_transfers(bus_id)
 WHERE received_at IS NULL AND cancelled_at IS NULL;
ALTER TABLE public.bus_station ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bus_transfers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bus_station,public.bus_transfers FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.bus_here(vehicle uuid) RETURNS uuid LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT coalesce(s.operator_id,b.operator_id) FROM public.buses b
 LEFT JOIN public.bus_station s ON s.bus_id=b.id WHERE b.id=vehicle
$$;
REVOKE ALL ON FUNCTION public.bus_here(uuid) FROM PUBLIC,anon,authenticated;

-- Private staff records. Only a trusted administrator can link a verified Auth profile.
CREATE TABLE public.bus_staff (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 operator_id uuid NOT NULL REFERENCES public.bus_depots(operator_id),
 profile_id uuid UNIQUE REFERENCES public.profiles(id),
 employee text NOT NULL CHECK(employee ~ '^CON-[0-9]{1,12}$'),
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
 nic text NOT NULL UNIQUE CHECK(nic ~ '^([0-9]{12}|[0-9]{9}[VX])$'),
 phone text NOT NULL CHECK(phone ~ '^0[0-9]{9}$'),
 email text NOT NULL UNIQUE CHECK(email ~ '^[^ @]+@[^ @]+[.][^ @]+$' AND length(email)<=254),
 enabled boolean NOT NULL DEFAULT true,
 UNIQUE(operator_id,employee),
 FOREIGN KEY(operator_id,profile_id) REFERENCES public.bus_depot_conductors(operator_id,conductor_id)
);
ALTER TABLE public.bus_staff ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bus_staff FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.bus_roster() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(s)||jsonb_build_object('ready',coalesce(p.active AND p.role='CONDUCTOR',false)) ORDER BY s.name),'[]')
 FROM public.bus_staff s LEFT JOIN public.profiles p ON p.id=s.profile_id
 JOIN public.profiles staff ON staff.id=s.operator_id
 JOIN public.bus_operators o ON o.profile_id=staff.id
 WHERE staff.id=auth.uid() AND staff.role='BUS_OPERATOR' AND staff.active AND o.approval_status='APPROVED'
$$;

CREATE FUNCTION public.bus_save_staff(p_record jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me uuid:=auth.uid(); key_id uuid:=(p_record->>'id')::uuid; person uuid;
  emp text:=upper(trim(p_record->>'employee')); full_name text:=trim(p_record->>'name');
  identity_no text:=upper(trim(p_record->>'nic')); contact text:=trim(p_record->>'phone');
  mail text:=lower(trim(p_record->>'email')); is_enabled boolean:=(p_record->>'enabled')::boolean;
BEGIN
 IF NOT EXISTS(SELECT FROM public.profiles p JOIN public.bus_operators o ON o.profile_id=p.id
 JOIN public.bus_depots d ON d.operator_id=p.id WHERE p.id=me AND p.active AND p.role='BUS_OPERATOR'
 AND o.approval_status='APPROVED') THEN RAISE insufficient_privilege; END IF;
 IF key_id IS NULL THEN
   INSERT INTO public.bus_staff(operator_id,employee,name,nic,phone,email,enabled)
   VALUES(me,emp,full_name,identity_no,contact,mail,is_enabled) RETURNING id INTO key_id;
 ELSE
   SELECT profile_id INTO person FROM public.bus_staff WHERE id=key_id AND operator_id=me FOR UPDATE;
   IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
   PERFORM 1 FROM public.profiles WHERE id=person FOR UPDATE;
   IF NOT is_enabled AND EXISTS(SELECT FROM public.trip_assignments a JOIN public.trips t ON t.id=a.trip_id
      WHERE a.conductor_id=person AND t.status NOT IN ('CANCELLED','COMPLETED')) THEN
      RAISE foreign_key_violation;
   END IF;
   UPDATE public.bus_staff SET employee=emp,name=full_name,nic=identity_no,phone=contact,email=mail,enabled=is_enabled WHERE id=key_id;
 END IF;
 RETURN key_id;
END $$;
REVOKE ALL ON FUNCTION public.bus_roster(),public.bus_save_staff(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bus_roster(),public.bus_save_staff(jsonb) TO authenticated;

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
    'targets',coalesce((SELECT jsonb_object_agg(m.route_id,m.destination_id) FROM public.bus_route_targets m JOIN public.routes r ON r.id=m.route_id WHERE r.operator_id=me),'{}'),
    'destinations',coalesce((SELECT jsonb_agg(jsonb_build_object('id',d.operator_id,'name',d.name||' ('||d.code||')') ORDER BY d.name)
      FROM public.bus_depots d JOIN public.profiles p ON p.id=d.operator_id
      JOIN public.bus_operators o ON o.profile_id=p.id WHERE p.active AND p.role='BUS_OPERATOR' AND o.approval_status='APPROVED'),'[]'),
    'incoming',coalesce((SELECT jsonb_agg(jsonb_build_object('id',x.trip_id,'plate',b.plate_number,'source',d.name,'number',t.trip_number))
      FROM public.bus_transfers x JOIN public.buses b ON b.id=x.bus_id JOIN public.bus_depots d ON d.operator_id=x.source_id
      JOIN public.trips t ON t.id=x.trip_id WHERE x.destination_id=me AND x.departed_at IS NOT NULL
      AND x.received_at IS NULL AND x.cancelled_at IS NULL),'[]'),
    'depot',(SELECT name FROM public.bus_depots WHERE operator_id=me),
    'conductors',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',coalesce(s.name,p.display_name)) ORDER BY coalesce(s.name,p.display_name))
      FROM public.profiles p JOIN public.bus_depot_conductors c ON c.conductor_id=p.id
      LEFT JOIN public.bus_staff s ON s.profile_id=p.id AND s.operator_id=me
      WHERE coalesce(s.enabled,true) AND c.operator_id=me AND p.active AND p.role='CONDUCTOR'),'[]'),
    'fleet',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',b.id,'plate',b.plate_number,
      'capacity',b.parcel_capacity,'reason',w.reason,'available',w.bus_id IS NULL AND NOT EXISTS(SELECT FROM public.trip_assignments a JOIN public.trips t ON t.id=a.trip_id WHERE a.bus_id=b.id AND t.status NOT IN ('COMPLETED','CANCELLED')) AND NOT EXISTS(SELECT FROM public.bus_transfers x WHERE x.bus_id=b.id AND x.received_at IS NULL AND x.cancelled_at IS NULL)) ORDER BY b.plate_number)
      FROM public.buses b LEFT JOIN public.bus_workshop w ON w.bus_id=b.id WHERE public.bus_here(b.id)=me),'[]'),
    'trips',COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'id',t.id,'number',t.trip_number,'route',r.name,'plate',b.plate_number,
      'conductor_id',p.id,'conductor',coalesce((SELECT s.name FROM public.bus_staff s WHERE s.operator_id=me AND s.profile_id=p.id),p.display_name),'departure',t.departure_at,'arrival',t.arrival_at,
      'destination',(SELECT d.name FROM public.bus_transfers x JOIN public.bus_depots d ON d.operator_id=x.destination_id WHERE x.trip_id=t.id),'status',t.status,'gps',to_jsonb(g),'incident',to_jsonb(i)) ORDER BY t.departure_at)
      FROM public.trips t JOIN public.routes r ON r.id=t.route_id
      JOIN public.trip_assignments a ON a.trip_id=t.id JOIN public.buses b ON b.id=a.bus_id
      JOIN public.profiles p ON p.id=a.conductor_id
      LEFT JOIN LATERAL (SELECT recorded_at,latitude,longitude,heading_deg
        FROM public.trip_locations WHERE trip_id=t.id AND recorded_at<=now()
        ORDER BY recorded_at DESC LIMIT 1) g ON true
      LEFT JOIN LATERAL (SELECT location,description FROM public.breakdown_reports
        WHERE trip_id=t.id AND resolved_at IS NULL ORDER BY created_at DESC LIMIT 1) i ON true
      WHERE r.operator_id=me AND (b.operator_id=me OR EXISTS(SELECT FROM public.bus_transfers x WHERE x.trip_id=t.id AND x.source_id=me AND x.bus_id=b.id))
        AND (t.arrival_at>now()-interval '7 days' OR t.status IN ('ON_ROUTE','BREAKDOWN','AT_HUB') OR t.status='SCHEDULED' OR i.location IS NOT NULL)),'[]')
  );
END $$;

-- Lock bus then conductor so two operators cannot book the same resource at once.
CREATE FUNCTION public.bus_assign(p_bus uuid,p_route uuid,p_conductor uuid,
  p_departure timestamptz,p_arrival timestamptz,p_destination uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid := auth.uid(); new_trip uuid := gen_random_uuid();
BEGIN
  IF NOT EXISTS(SELECT FROM public.profiles WHERE id=me AND role='BUS_OPERATOR' AND active)
    OR NOT EXISTS(SELECT FROM public.bus_operators WHERE profile_id=me AND approval_status='APPROVED')
    OR EXISTS(SELECT FROM public.bus_route_targets WHERE route_id=p_route AND destination_id<>p_destination)
    OR NOT EXISTS(SELECT FROM public.routes WHERE id=p_route AND operator_id=me)
    THEN RAISE insufficient_privilege; END IF;
  IF p_departure IS NULL OR p_arrival IS NULL OR NOT isfinite(p_arrival)
    OR p_departure < now() OR p_arrival<=p_departure THEN
    RAISE EXCEPTION 'Invalid trip times' USING ERRCODE='22023';
  END IF;
  PERFORM 1 FROM public.buses WHERE id=p_bus FOR UPDATE;
  IF NOT FOUND OR public.bus_here(p_bus) IS DISTINCT FROM me OR NOT EXISTS(SELECT FROM public.bus_depots WHERE operator_id=me) OR NOT EXISTS(SELECT FROM public.bus_depots d JOIN public.profiles p ON p.id=d.operator_id JOIN public.bus_operators o ON o.profile_id=p.id WHERE p.id=p_destination AND p.active AND p.role='BUS_OPERATOR' AND o.approval_status='APPROVED') THEN RAISE insufficient_privilege; END IF;
  PERFORM 1 FROM public.profiles p JOIN public.bus_depot_conductors c ON c.conductor_id=p.id
    WHERE p.id=p_conductor AND c.operator_id=me AND p.active AND p.role='CONDUCTOR' FOR UPDATE OF p,c;
  IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
  IF EXISTS(SELECT FROM public.bus_staff WHERE profile_id=p_conductor AND operator_id=me AND NOT enabled) THEN RAISE insufficient_privilege; END IF;
  IF EXISTS(SELECT FROM public.bus_workshop WHERE bus_id=p_bus)
    OR EXISTS(SELECT FROM public.trip_assignments a JOIN public.trips t ON t.id=a.trip_id
      WHERE (a.bus_id=p_bus OR a.conductor_id=p_conductor)
        AND t.status NOT IN ('CANCELLED','COMPLETED')
        AND (a.bus_id=p_bus OR t.status='BREAKDOWN' OR (t.departure_at<p_arrival AND t.arrival_at>p_departure)))
    THEN RAISE EXCEPTION 'Trip conflict or vehicle unavailable' USING ERRCODE='23505'; END IF;
  INSERT INTO public.trips(id,trip_number,route_id,departure_at,arrival_at)
    VALUES(new_trip,'BB-'||upper(left(new_trip::text,8)),p_route,p_departure,p_arrival);
  INSERT INTO public.trip_assignments(trip_id,bus_id,conductor_id)
    VALUES(new_trip,p_bus,p_conductor);
  INSERT INTO public.bus_transfers(trip_id,bus_id,source_id,destination_id) VALUES(new_trip,p_bus,me,p_destination);
  RETURN new_trip;
END $$;

-- Block new assignments in workshop. Existing bookings must be addressed first.
CREATE FUNCTION public.bus_maintenance(p_bus uuid,p_reason text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM 1 FROM public.buses b JOIN public.profiles p ON p.id=auth.uid()
    WHERE b.id=p_bus AND p.id=auth.uid() AND p.active AND p.role='BUS_OPERATOR'
    AND EXISTS(SELECT FROM public.bus_operators WHERE profile_id=p.id AND approval_status='APPROVED') FOR UPDATE OF b;
  IF NOT FOUND OR public.bus_here(p_bus) IS DISTINCT FROM auth.uid() THEN RAISE insufficient_privilege; END IF;
  IF EXISTS(SELECT FROM public.bus_transfers WHERE bus_id=p_bus AND received_at IS NULL AND cancelled_at IS NULL) THEN RAISE unique_violation; END IF;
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
    WHERE t.id=p_trip AND p.id=auth.uid() AND EXISTS(SELECT FROM public.bus_transfers x WHERE x.trip_id=p_trip AND x.source_id=p.id AND x.departed_at IS NULL) AND p.active
    AND EXISTS(SELECT FROM public.bus_operators WHERE profile_id=p.id AND approval_status='APPROVED')
    AND p.role='BUS_OPERATOR' AND t.status='SCHEDULED' AND t.departure_at>now() FOR UPDATE OF t;
  IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
  IF EXISTS(SELECT FROM public.parcel_legs WHERE trip_id=p_trip)
    OR EXISTS(SELECT FROM public.trip_locations WHERE trip_id=p_trip) THEN
    RAISE EXCEPTION 'Linked trip' USING ERRCODE='23503'; END IF;
  UPDATE public.bus_transfers SET cancelled_at=now() WHERE trip_id=p_trip;
  UPDATE public.trips SET status='CANCELLED' WHERE id=p_trip;
  RETURN true;
END $$;

-- Manual handover. Do not infer arrival from the timetable or a GPS fix.
CREATE FUNCTION public.bus_transfer_step(p_trip uuid,p_action text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me uuid:=auth.uid(); x public.bus_transfers%ROWTYPE; st text;
BEGIN
 IF NOT EXISTS(SELECT FROM public.profiles p JOIN public.bus_operators o ON o.profile_id=p.id
    WHERE p.id=me AND p.active AND p.role='BUS_OPERATOR' AND o.approval_status='APPROVED') THEN RAISE insufficient_privilege; END IF;
 SELECT status INTO st FROM public.trips WHERE id=p_trip FOR UPDATE;
 SELECT * INTO x FROM public.bus_transfers WHERE trip_id=p_trip AND cancelled_at IS NULL AND received_at IS NULL FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT FROM public.trip_assignments WHERE trip_id=p_trip AND bus_id=x.bus_id)
    OR EXISTS(SELECT FROM public.breakdown_reports WHERE trip_id=p_trip AND resolved_at IS NULL)
    THEN RAISE insufficient_privilege; END IF;
 PERFORM 1 FROM public.buses WHERE id=x.bus_id FOR UPDATE;
 IF p_action='depart' AND me=x.source_id AND x.departed_at IS NULL AND st IN ('SCHEDULED','ON_ROUTE') THEN
   UPDATE public.bus_transfers SET departed_at=now() WHERE trip_id=p_trip;
   UPDATE public.trips SET status='ON_ROUTE' WHERE id=p_trip AND status='SCHEDULED';
 ELSIF p_action='receive' AND me=x.destination_id AND x.departed_at IS NOT NULL AND st IN ('ON_ROUTE','AT_HUB','COMPLETED') THEN
   IF st<>'COMPLETED' AND EXISTS(SELECT FROM public.parcel_legs WHERE trip_id=p_trip) THEN RAISE foreign_key_violation; END IF;
   UPDATE public.bus_transfers SET received_at=now() WHERE trip_id=p_trip;
   UPDATE public.trips SET status='COMPLETED' WHERE id=p_trip AND status<>'COMPLETED';
   INSERT INTO public.bus_station VALUES(x.bus_id,me) ON CONFLICT(bus_id) DO UPDATE SET operator_id=excluded.operator_id;
 ELSE RAISE insufficient_privilege;
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.bus_transfer_step(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bus_transfer_step(uuid,text) TO authenticated;

REVOKE ALL ON FUNCTION public.bus_operations(), public.bus_assign(uuid,uuid,uuid,timestamptz,timestamptz,uuid),
  public.bus_maintenance(uuid,text), public.bus_cancel(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bus_operations(), public.bus_assign(uuid,uuid,uuid,timestamptz,timestamptz,uuid),
  public.bus_maintenance(uuid,text), public.bus_cancel(uuid) TO authenticated;
ROLLBACK;
SELECT to_regclass('public.bus_timetable_entries') IS NULL
 AND to_regclass('public.bus_staff') IS NULL
 AND to_regclass('public.bus_depots') IS NULL AS rollback_ok,
 (SELECT count(*) FROM public.bus_operators bo JOIN public.profiles p ON p.id=bo.profile_id
 WHERE p.active AND p.role='BUS_OPERATOR' AND bo.approval_status='APPROVED') AS approved_operators,
 (SELECT count(*) FROM public.profiles WHERE active AND role='CONDUCTOR') AS active_conductors;
