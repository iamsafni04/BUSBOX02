-- Team review only. Confirm the project depot mapping before running.
-- NTC corridor endpoints from 09-reference, not platforms or live schedules.
-- MK = Mattakkuliya for Colombo, KN = Kandy North. No inferred return trips.
BEGIN;
SET LOCAL lock_timeout='3s';
WITH plan(num,origin,destination,src,dst) AS (
 VALUES ('1','Colombo 11','Kandy','MK','KN'),
        ('48-1','Colombo','Batticaloa','MK','BT'),
        ('49','Colombo','Trincomalee','MK','TM'),
        ('87','Colombo','Jaffna','MK','JF')
), ready AS (
 SELECT d.code,d.operator_id FROM public.bus_depots d
 JOIN public.bus_batch_candidates() c ON c.uid=d.operator_id AND c.code=d.code
 JOIN public.profiles p ON p.id=d.operator_id AND p.active AND p.role='BUS_OPERATOR'
 JOIN public.bus_operators o ON o.profile_id=p.id AND o.approval_status='APPROVED'
), checked AS (
 SELECT plan.*,origin||' → '||destination AS label,
 a.operator_id AS owner_id,b.operator_id AS target_id,
 EXISTS (SELECT FROM public.bus_reference_v1 WHERE kind='route'
   AND payload->>'number'=num AND payload->>'from'=origin AND payload->>'to'=destination) AS verified
 FROM plan LEFT JOIN ready a ON a.code=src LEFT JOIN ready b ON b.code=dst
), added AS (
 INSERT INTO public.routes(operator_id,name)
 SELECT owner_id,label FROM checked WHERE verified AND owner_id IS NOT NULL AND target_id IS NOT NULL
 ON CONFLICT DO NOTHING RETURNING id,operator_id,name
), fresh AS (
 SELECT c.*,a.id FROM checked c JOIN added a ON a.operator_id=c.owner_id AND a.name=c.label
), targets AS (
 INSERT INTO public.bus_route_targets(route_id,destination_id)
 SELECT id,target_id FROM fresh RETURNING route_id
), stops AS (
 INSERT INTO public.route_stops(route_id,position,roadside_name)
 SELECT f.id,s.pos,s.place FROM fresh f JOIN targets t ON t.route_id=f.id
 CROSS JOIN LATERAL (VALUES (1,f.origin),(2,f.destination)) s(pos,place)
 RETURNING route_id
)
SELECT c.num,c.label,c.src,c.dst,
 CASE WHEN NOT c.verified THEN 'Check reference'
 WHEN c.owner_id IS NULL OR c.target_id IS NULL THEN 'Check approval and depot links'
 WHEN f.id IS NULL THEN 'Existing route skipped'
 ELSE 'Added' END AS result,
 (SELECT count(*) FROM stops WHERE route_id=f.id) AS stops_added
FROM checked c LEFT JOIN fresh f USING(num) ORDER BY c.num;
COMMIT;
