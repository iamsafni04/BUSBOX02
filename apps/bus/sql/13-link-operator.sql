-- Authorized project admin only. Paste the NEW operator Auth UID in place of NULL.
-- For the first test keep BT. Run again after the admin approves the company.
BEGIN;
SET LOCAL lock_timeout='3s';
DO $link$
DECLARE
  operator_uid uuid := NULL;
  depot_code text := 'BT';
  depot_name text;
  login_email text;
  company_status text;
BEGIN
  SELECT payload->>'name' INTO STRICT depot_name FROM public.bus_reference_v1
    WHERE kind='depot' AND payload->>'code'=depot_code;
  login_email:=regexp_replace(lower(depot_name),'[^a-z0-9]','','g')||'@busbox.lk';
  IF operator_uid IS NULL OR NOT EXISTS(SELECT FROM auth.users WHERE id=operator_uid
    AND lower(email)=login_email AND email_confirmed_at IS NOT NULL AND deleted_at IS NULL)
    THEN RAISE EXCEPTION 'Check confirmed Auth UID for %',login_email; END IF;
  INSERT INTO public.profiles(id,display_name,role,active,email)
    VALUES(operator_uid,depot_name||' Operator','BUS_OPERATOR',true,login_email)
    ON CONFLICT(id) DO NOTHING;
  IF NOT EXISTS(SELECT FROM public.profiles WHERE id=operator_uid AND active AND role='BUS_OPERATOR')
    THEN RAISE EXCEPTION 'Existing profile inactive or different role. Admin review required. No changes saved.'; END IF;
  IF EXISTS(SELECT FROM public.bus_depots WHERE (operator_id=operator_uid AND code<>depot_code)
    OR (code=depot_code AND operator_id<>operator_uid)) THEN RAISE EXCEPTION 'Depot already linked elsewhere'; END IF;
  INSERT INTO public.bus_operators(profile_id,company_name,approval_status)
    VALUES(operator_uid,depot_name||' Depot','PENDING') ON CONFLICT(profile_id) DO NOTHING;
  SELECT approval_status INTO STRICT company_status FROM public.bus_operators WHERE profile_id=operator_uid FOR UPDATE;
  IF company_status='APPROVED' THEN
    INSERT INTO public.bus_depots(operator_id,code,name) VALUES(operator_uid,depot_code,depot_name)
      ON CONFLICT(operator_id) DO NOTHING;
  ELSIF company_status<>'PENDING' THEN RAISE EXCEPTION 'Company blocked. Contact admin.';
  END IF;
END $link$;
COMMIT;
SELECT p.display_name,o.approval_status,d.code,
 CASE WHEN o.approval_status='APPROVED' AND d.code IS NOT NULL THEN 'LINKED'
 WHEN o.approval_status='APPROVED' THEN 'RUN LINK AGAIN' ELSE 'WAIT FOR ADMIN' END AS step
FROM public.bus_operators o JOIN public.profiles p ON p.id=o.profile_id
LEFT JOIN public.bus_depots d ON d.operator_id=p.id WHERE p.role='BUS_OPERATOR' ORDER BY p.display_name;
