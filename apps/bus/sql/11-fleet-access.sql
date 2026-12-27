-- Run once after part4-install. Review in staging before applying.
BEGIN;
SET LOCAL lock_timeout='3s';
-- Retire direct writes from this module. Keep team read policies intact.
ALTER POLICY bus_operator_insert_buses ON public.buses WITH CHECK(false);
ALTER POLICY bus_operator_update_buses ON public.buses USING(false) WITH CHECK(false);

CREATE FUNCTION public.bus_fleet_directory() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me uuid:=auth.uid(); admin_mode boolean;
BEGIN
 SELECT role='ADMIN' INTO admin_mode FROM public.profiles WHERE id=me AND active AND role IN ('ADMIN','BUS_OPERATOR');
 IF NOT FOUND OR (NOT admin_mode AND NOT EXISTS(
 SELECT FROM public.bus_depots d JOIN public.bus_operators o ON o.profile_id=d.operator_id
 WHERE d.operator_id=me AND o.approval_status='APPROVED')) THEN RAISE insufficient_privilege; END IF;
 RETURN jsonb_build_object('depots',coalesce((SELECT jsonb_agg(jsonb_build_object('id',d.operator_id,'name',d.name||' ('||d.code||')') ORDER BY d.name)
 FROM public.bus_depots d JOIN public.bus_operators o ON o.profile_id=d.operator_id JOIN public.profiles p ON p.id=d.operator_id
 WHERE (admin_mode OR d.operator_id=me) AND o.approval_status='APPROVED' AND p.active AND p.role='BUS_OPERATOR'),'[]'),
 'vehicles',coalesce((SELECT jsonb_agg(jsonb_build_object('id',b.id,'plate_number',b.plate_number,
 'parcel_capacity',b.parcel_capacity,'home',h.name,'depot',d.name,'destination',dest.name,
 'route',journey.name,'departure',journey.departure_at,'arrival',journey.arrival_at,
 'status',CASE WHEN w.bus_id IS NOT NULL THEN 'Maintenance' WHEN x.departed_at IS NOT NULL THEN 'In transit'
 WHEN journey.status IS NOT NULL THEN journey.status WHEN x.bus_id IS NOT NULL THEN 'Reserved' ELSE 'Available' END,
 'editable',(admin_mode OR d.operator_id=me) AND x.bus_id IS NULL AND journey.status IS NULL)
 ORDER BY (d.operator_id=me) DESC NULLS LAST,b.plate_number)
 FROM public.buses b LEFT JOIN public.bus_depots h ON h.operator_id=b.operator_id
 LEFT JOIN public.bus_depots d ON d.operator_id=public.bus_here(b.id)
 LEFT JOIN public.bus_workshop w ON w.bus_id=b.id
 LEFT JOIN public.bus_transfers x ON x.bus_id=b.id AND x.received_at IS NULL AND x.cancelled_at IS NULL
 LEFT JOIN public.bus_depots dest ON dest.operator_id=x.destination_id
 LEFT JOIN LATERAL (SELECT r.name,t.status,t.departure_at,t.arrival_at FROM public.trip_assignments a
 JOIN public.trips t ON t.id=a.trip_id JOIN public.routes r ON r.id=t.route_id
 WHERE a.bus_id=b.id AND t.status NOT IN ('CANCELLED','COMPLETED') ORDER BY t.departure_at LIMIT 1) journey ON true),'[]'));
END $$;

CREATE FUNCTION public.bus_save_vehicle(p_bus uuid,p_depot uuid,p_plate text,p_capacity integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me uuid:=auth.uid(); target uuid; result uuid;
BEGIN
 IF p_capacity IS NULL OR p_capacity<1 THEN RAISE invalid_parameter_value; END IF;
 IF p_bus IS NULL THEN
   target:=p_depot;
   IF p_plate IS NULL OR length(trim(p_plate)) NOT BETWEEN 1 AND 24 THEN RAISE invalid_parameter_value; END IF;
 ELSE
   PERFORM 1 FROM public.buses WHERE id=p_bus FOR UPDATE;
   IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
   target:=public.bus_here(p_bus);
   IF EXISTS(SELECT FROM public.bus_transfers WHERE bus_id=p_bus AND received_at IS NULL AND cancelled_at IS NULL)
    OR EXISTS(SELECT FROM public.trip_assignments a JOIN public.trips t ON t.id=a.trip_id WHERE a.bus_id=p_bus AND t.status NOT IN ('CANCELLED','COMPLETED'))
    THEN RAISE unique_violation; END IF;
 END IF;
 IF NOT EXISTS(SELECT FROM public.profiles WHERE id=me AND active AND (role='ADMIN' OR (role='BUS_OPERATOR' AND me=target)))
 OR NOT EXISTS(SELECT FROM public.bus_depots d JOIN public.bus_operators o ON o.profile_id=d.operator_id
 JOIN public.profiles p ON p.id=d.operator_id WHERE d.operator_id=target AND p.active AND p.role='BUS_OPERATOR' AND o.approval_status='APPROVED')
 THEN RAISE insufficient_privilege; END IF;
 IF p_bus IS NULL THEN
   INSERT INTO public.buses(operator_id,plate_number,parcel_capacity) VALUES(target,upper(trim(p_plate)),p_capacity) RETURNING id INTO result;
 ELSE
   UPDATE public.buses SET parcel_capacity=p_capacity WHERE id=p_bus RETURNING id INTO result;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.bus_fleet_directory(),public.bus_save_vehicle(uuid,uuid,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bus_fleet_directory(),public.bus_save_vehicle(uuid,uuid,text,integer) TO authenticated;
COMMIT;
