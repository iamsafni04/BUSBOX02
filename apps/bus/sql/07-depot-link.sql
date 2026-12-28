-- Lead review only. Run once per confirmed depot and conductor after 05 and 06.
-- Supply existing profile UUIDs from trusted staff registration, never passwords.
-- This file does not create logins or change roles.
BEGIN;
DO $link$
DECLARE
  v_operator uuid := NULL;
  v_conductor uuid := NULL;
  v_code text := NULL;
  v_name text := NULL;
  -- Optional private record from the operator form. Verify identity before linking.
  v_staff uuid := NULL;
BEGIN
  IF nullif(trim(v_code),'') IS NULL OR nullif(trim(v_name),'') IS NULL
    OR NOT EXISTS(SELECT FROM public.profiles WHERE id=v_operator AND active AND role='BUS_OPERATOR')
    OR NOT EXISTS(SELECT FROM public.profiles WHERE id=v_conductor AND active AND role='CONDUCTOR')
    THEN RAISE EXCEPTION 'Supply an active operator, registered conductor, depot code and depot name'; END IF;
  INSERT INTO public.bus_depots(operator_id,code,name) VALUES(v_operator,trim(v_code),trim(v_name))
    ON CONFLICT(operator_id) DO NOTHING;
  IF NOT EXISTS(SELECT FROM public.bus_depots WHERE operator_id=v_operator AND code=trim(v_code) AND name=trim(v_name))
    THEN RAISE EXCEPTION 'Operator already belongs to another depot'; END IF;
  INSERT INTO public.bus_depot_conductors(operator_id,conductor_id) VALUES(v_operator,v_conductor)
    ON CONFLICT DO NOTHING;
  IF v_staff IS NOT NULL THEN
    UPDATE public.bus_staff SET profile_id=v_conductor
    WHERE id=v_staff AND operator_id=v_operator AND (profile_id IS NULL OR profile_id=v_conductor);
    IF NOT FOUND THEN RAISE EXCEPTION 'Check the staff record and depot'; END IF;
  END IF;
END $link$;
COMMIT;
