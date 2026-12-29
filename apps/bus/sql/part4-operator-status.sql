-- Operator counts only. No credentials or personal data.
SELECT p.active, coalesce(o.approval_status,'NO COMPANY LINK') AS company_status, count(*) AS operators
FROM public.profiles p LEFT JOIN public.bus_operators o ON o.profile_id=p.id
WHERE p.role='BUS_OPERATOR' GROUP BY p.active,o.approval_status ORDER BY 1,2;