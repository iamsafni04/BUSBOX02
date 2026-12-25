-- Read-only checks after 06 and 09. Run as project owner.
SELECT kind,expected,count(r.kind) AS actual,count(r.kind)=expected AS matches
FROM (VALUES ('town',1837),('depot',109),('route',5),('archive',200)) e(kind,expected)
LEFT JOIN public.bus_reference_v1 r USING(kind) GROUP BY kind,expected ORDER BY kind;
SELECT (SELECT count(*) FROM public.bus_depots) linked_operators,
 (SELECT count(*) FROM public.bus_route_targets) fixed_destinations,
 (SELECT count(*) FROM public.bus_transfers WHERE received_at IS NULL AND cancelled_at IS NULL) open_transfers;
SELECT payload FROM public.bus_reference_v1 WHERE kind='route';
