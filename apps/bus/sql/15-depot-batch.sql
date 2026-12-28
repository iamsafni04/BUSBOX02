-- Run after setup-all.cjs. Only tagged, confirmed depot identities qualify.
-- No existing account roles or approval states are changed by this installation.
BEGIN;
SET LOCAL lock_timeout='3s';
CREATE OR REPLACE FUNCTION public.bus_batch_candidates() RETURNS TABLE
(uid uuid, code text, depot text, login text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT u.id,r.payload->>'code',r.payload->>'name',lower(u.email)
 FROM public.bus_reference_v1 r JOIN auth.users u
 ON u.raw_app_meta_data->>'busbox_setup_depot'=r.payload->>'code'
 AND lower(u.email)=regexp_replace(lower(r.payload->>'name'),'[^a-z0-9]','','g')||'@busbox.lk'
 WHERE r.kind='depot' AND u.email_confirmed_at IS NOT NULL AND u.deleted_at IS NULL
 AND ((r.payload->>'code'='BT' AND u.id='dbfb1f67-af61-4dee-af1a-798674795ffd')
 OR (r.payload->>'code'<>'BT' AND u.raw_app_meta_data->>'busbox_batch'='depot-v1'))
$$;
REVOKE ALL ON FUNCTION public.bus_batch_candidates() FROM PUBLIC,anon,authenticated;

INSERT INTO public.profiles(id,display_name,role,active,email)
 SELECT uid,depot||' Operator','BUS_OPERATOR',true,login FROM public.bus_batch_candidates()
 ON CONFLICT(id) DO NOTHING;
INSERT INTO public.bus_operators(profile_id,company_name,approval_status)
 SELECT uid,depot||' Depot','PENDING' FROM public.bus_batch_candidates() c
 JOIN public.profiles p ON p.id=c.uid AND p.role='BUS_OPERATOR' AND p.active AND lower(p.email)=c.login
 ON CONFLICT(profile_id) DO NOTHING;

-- The signed-in admin reviews and submits the exact selected IDs.
CREATE OR REPLACE FUNCTION public.bus_review_batch(p_ids uuid[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE reviewer uuid:=auth.uid(); entry record; processed int:=0;
BEGIN
 IF NOT EXISTS(SELECT FROM public.profiles WHERE id=reviewer AND active AND role='ADMIN')
 THEN RAISE insufficient_privilege; END IF;
 IF p_ids IS NULL OR cardinality(p_ids)>109 THEN RAISE invalid_parameter_value; END IF;
 FOR entry IN SELECT c.* FROM public.bus_batch_candidates() c
   JOIN public.bus_operators o ON o.profile_id=c.uid AND o.company_name=c.depot||' Depot'
   JOIN public.profiles p ON p.id=c.uid AND p.role='BUS_OPERATOR' AND p.active AND lower(p.email)=c.login
   WHERE c.uid=ANY(p_ids) AND o.approval_status IN ('PENDING','APPROVED')
   AND NOT EXISTS(SELECT FROM public.bus_depots d WHERE d.code=c.code OR d.operator_id=c.uid)
   ORDER BY c.code FOR UPDATE OF o,p
 LOOP
   UPDATE public.bus_operators SET approval_status='APPROVED',approved_by=reviewer,approved_at=now()
     WHERE profile_id=entry.uid AND approval_status='PENDING';
   INSERT INTO public.bus_depots(operator_id,code,name) VALUES(entry.uid,entry.code,entry.depot);
   processed:=processed+1;
 END LOOP;
 IF processed<>cardinality(p_ids) THEN RAISE EXCEPTION 'Batch changed. Refresh before retrying.'; END IF;
 RETURN COALESCE((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.code)
   FROM public.bus_batch_candidates() c
   JOIN public.bus_operators o ON o.profile_id=c.uid AND o.company_name=c.depot||' Depot'
   JOIN public.profiles p ON p.id=c.uid AND p.role='BUS_OPERATOR' AND p.active AND lower(p.email)=c.login
   WHERE o.approval_status IN ('PENDING','APPROVED')
   AND NOT EXISTS(SELECT FROM public.bus_depots d WHERE d.code=c.code OR d.operator_id=c.uid)),'[]');
END $$;
REVOKE ALL ON FUNCTION public.bus_review_batch(uuid[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.bus_review_batch(uuid[]) TO authenticated;
COMMIT;
SELECT count(*) AS matched, count(*) FILTER(WHERE approval_status='PENDING') AS pending,
 count(d.operator_id) AS linked FROM public.bus_batch_candidates() c
 LEFT JOIN public.bus_operators o ON o.profile_id=c.uid
 LEFT JOIN public.bus_depots d ON d.operator_id=c.uid AND d.code=c.code;
