-- Read-only. Run before and after the route import in SQL Editor.
SELECT (SELECT count(*) FROM public.buses) AS buses,
 (SELECT count(*) FROM public.routes) AS routes,
 (SELECT count(*) FROM public.route_stops) AS stops,
 (SELECT jsonb_agg(r.name ORDER BY r.name) FROM public.routes r
  WHERE NOT EXISTS (SELECT FROM public.route_stops s WHERE s.route_id=r.id)) AS routes_without_stops,
 (SELECT count(*) FROM public.bus_depots) AS linked_depots,
 count(c.uid) FILTER (WHERE o.approval_status='PENDING') AS pending_candidates,
 jsonb_agg(jsonb_build_object('operator',p.display_name,'candidate',c.code,
   'linked',d.code,'active',p.active) ORDER BY p.display_name)
   FILTER (WHERE o.approval_status='APPROVED') AS approved_operators
FROM public.bus_operators o JOIN public.profiles p ON p.id=o.profile_id
LEFT JOIN public.bus_batch_candidates() c ON c.uid=p.id
LEFT JOIN public.bus_depots d ON d.operator_id=p.id;
