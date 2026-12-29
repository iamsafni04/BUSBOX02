-- ============================================================================
-- BusBox Hub Management — Production RLS, Grants & Atomic RPCs
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- Prerequisite: Shared tables from Conductor/Customer modules already exist.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Hub Operator RLS Policies
-- ----------------------------------------------------------------------------

-- Hub memberships: operator can read their own hub assignment
DROP POLICY IF EXISTS "hub_read_own_membership" ON public.hub_memberships;
CREATE POLICY "hub_read_own_membership" ON public.hub_memberships
  FOR SELECT TO authenticated
  USING (operator_id = (SELECT auth.uid()));

-- Parcels: Only active Hub Operators or Admins can update parcels
DROP POLICY IF EXISTS "hub_read_parcels" ON public.parcels;
CREATE POLICY "hub_read_parcels" ON public.parcels
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "hub_update_parcels" ON public.parcels;
CREATE POLICY "hub_update_parcels" ON public.parcels
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('HUB_OPERATOR', 'ADMIN')
        AND p.active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('HUB_OPERATOR', 'ADMIN')
        AND p.active = true
    )
  );

-- Handling events: Only active Hub Operators or Admins can log INTAKE, RECEIPT, DELIVER
DROP POLICY IF EXISTS "hub_insert_handling_events" ON public.handling_events;
CREATE POLICY "hub_insert_handling_events" ON public.handling_events
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_id = (SELECT auth.uid())
    AND action IN ('INTAKE', 'RECEIPT', 'DELIVER')
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('HUB_OPERATOR', 'ADMIN')
        AND p.active = true
    )
  );

-- Hub receipts: Hub Operators can insert receipts for their own hub
DROP POLICY IF EXISTS "hub_read_own_receipts" ON public.hub_receipts;
CREATE POLICY "hub_read_own_receipts" ON public.hub_receipts
  FOR SELECT TO authenticated
  USING (operator_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "hub_insert_own_receipts" ON public.hub_receipts;
CREATE POLICY "hub_insert_own_receipts" ON public.hub_receipts
  FOR INSERT TO authenticated
  WITH CHECK (operator_id = (SELECT auth.uid()));

-- Delivery verifications: Only active Hub Operators or Admins can record OTP / IDENTITY_CHECK
DROP POLICY IF EXISTS "hub_insert_delivery_verifications" ON public.delivery_verifications;
CREATE POLICY "hub_insert_delivery_verifications" ON public.delivery_verifications
  FOR INSERT TO authenticated
  WITH CHECK (
    verifier_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('HUB_OPERATOR', 'ADMIN')
        AND p.active = true
    )
  );

-- Exceptions: Only active Hub Operators or Admins can read/report hub exceptions
DROP POLICY IF EXISTS "hub_read_exceptions" ON public.exceptions;
CREATE POLICY "hub_read_exceptions" ON public.exceptions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('HUB_OPERATOR', 'ADMIN')
        AND p.active = true
    )
  );

DROP POLICY IF EXISTS "hub_insert_exceptions" ON public.exceptions;
CREATE POLICY "hub_insert_exceptions" ON public.exceptions
  FOR INSERT TO authenticated
  WITH CHECK (
    reported_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('HUB_OPERATOR', 'ADMIN')
        AND p.active = true
    )
  );

-- Complaints & Notifications (scoped to Hub Operators/Admins so customers only see their own complaints)
DROP POLICY IF EXISTS "hub_read_complaints" ON public.complaints;
CREATE POLICY "hub_read_complaints" ON public.complaints
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('HUB_OPERATOR', 'ADMIN')
        AND p.active = true
    )
  );

DROP POLICY IF EXISTS "hub_insert_complaints" ON public.complaints;
CREATE POLICY "hub_insert_complaints" ON public.complaints
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('HUB_OPERATOR', 'ADMIN')
        AND p.active = true
    )
  );

DROP POLICY IF EXISTS "hub_read_notifications" ON public.notifications;
CREATE POLICY "hub_read_notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING (recipient_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "hub_update_notifications" ON public.notifications;
CREATE POLICY "hub_update_notifications" ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 2. Table-Level Grants for Supabase Data API
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, UPDATE ON public.parcels TO authenticated;
GRANT SELECT, INSERT ON public.parcel_events TO authenticated;
GRANT SELECT, INSERT ON public.handling_events TO authenticated;
GRANT SELECT, INSERT ON public.hub_receipts TO authenticated;
GRANT SELECT, INSERT ON public.delivery_verifications TO authenticated;
GRANT SELECT, INSERT ON public.complaints TO authenticated;
GRANT SELECT, INSERT ON public.exceptions TO authenticated;
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT SELECT ON public.hubs, public.hub_memberships, public.trips, public.trip_assignments, public.buses TO authenticated;

-- Optional: allow Hub Operators to read customer_parcel_details if that table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'customer_parcel_details'
  ) THEN
    EXECUTE 'GRANT SELECT ON public.customer_parcel_details TO authenticated';
    EXECUTE 'DROP POLICY IF EXISTS "hub_read_customer_parcel_details" ON public.customer_parcel_details';
    EXECUTE 'CREATE POLICY "hub_read_customer_parcel_details" ON public.customer_parcel_details FOR SELECT TO authenticated USING (true)';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. Atomic RPC: Accept Parcel at Hub (Intake + Receipt + Timeline)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_parcel_at_hub(
  p_parcel_id text,
  p_hub_id uuid,
  p_request_id uuid DEFAULT gen_random_uuid()
)
RETURNS public.parcels
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_operator_id uuid := auth.uid();
  v_hub_code text;
  v_hub_name text;
  v_event_id uuid;
  v_parcel public.parcels;
BEGIN
  IF v_operator_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT code, name INTO v_hub_code, v_hub_name
  FROM public.hubs
  WHERE id = p_hub_id;

  IF v_hub_code IS NULL THEN
    RAISE EXCEPTION 'Hub not found: %', p_hub_id;
  END IF;

  -- Update parcel status
  UPDATE public.parcels
  SET parcel_status = 'AT_ORIGIN_HUB',
      handover_status = 'Drop-off Verified'
  WHERE id = p_parcel_id
  RETURNING * INTO v_parcel;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parcel not found: %', p_parcel_id;
  END IF;

  -- Record custody handling event
  INSERT INTO public.handling_events (parcel_id, actor_id, action, request_id)
  VALUES (p_parcel_id, v_operator_id, 'INTAKE', p_request_id)
  ON CONFLICT (parcel_id, leg_id, action) DO UPDATE SET request_id = EXCLUDED.request_id
  RETURNING id INTO v_event_id;

  -- Record hub receipt (enforces hub_memberships FK)
  INSERT INTO public.hub_receipts (event_id, hub_id, operator_id)
  VALUES (v_event_id, p_hub_id, v_operator_id)
  ON CONFLICT (event_id) DO NOTHING;

  -- Append customer-visible timeline event
  INSERT INTO public.parcel_events (parcel_id, title, hub_code, status)
  VALUES (p_parcel_id, 'Accepted at ' || v_hub_name, v_hub_code, 'Completed');

  RETURN v_parcel;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Atomic RPC: Verify Parcel Delivery (OTP / Identity Check)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_parcel_delivery(
  p_parcel_id text,
  p_method text DEFAULT 'OTP',
  p_otp text DEFAULT NULL,
  p_request_id uuid DEFAULT gen_random_uuid()
)
RETURNS public.parcels
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_operator_id uuid := auth.uid();
  v_parcel public.parcels;
BEGIN
  IF v_operator_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_method NOT IN ('OTP', 'IDENTITY_CHECK') THEN
    RAISE EXCEPTION 'Invalid verification method: %', p_method;
  END IF;

  IF p_method = 'OTP' AND (p_otp IS NULL OR length(btrim(p_otp)) < 4) THEN
    RAISE EXCEPTION 'Valid OTP is required';
  END IF;

  -- Record verification
  INSERT INTO public.delivery_verifications (parcel_id, verifier_id, method, verified_at)
  VALUES (p_parcel_id, v_operator_id, p_method, now());

  -- Record custody DELIVER event
  INSERT INTO public.handling_events (parcel_id, actor_id, action, request_id)
  VALUES (p_parcel_id, v_operator_id, 'DELIVER', p_request_id)
  ON CONFLICT (parcel_id, leg_id, action) DO NOTHING;

  -- Update parcel status
  UPDATE public.parcels
  SET parcel_status = 'DELIVERED',
      handover_status = 'Collected'
  WHERE id = p_parcel_id
  RETURNING * INTO v_parcel;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parcel not found: %', p_parcel_id;
  END IF;

  -- Append customer-visible timeline event
  INSERT INTO public.parcel_events (parcel_id, title, hub_code, status)
  VALUES (p_parcel_id, 'Delivered to receiver (' || p_method || ')', NULL, 'Completed');

  RETURN v_parcel;
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_parcel_at_hub(text, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_parcel_delivery(text, text, text, uuid) TO authenticated;

COMMIT;

-- ============================================================================
-- 5. Provision a Hub Operator (Run after creating user in Supabase Auth)
-- Replace <AUTH_USER_UUID> and <HUB_UUID> with real IDs from your dashboard.
-- ============================================================================
-- INSERT INTO public.profiles (id, display_name, role)
-- VALUES ('<AUTH_USER_UUID>', 'Amna (Colombo Hub)', 'HUB_OPERATOR')
-- ON CONFLICT (id) DO UPDATE SET role = 'HUB_OPERATOR';
--
-- INSERT INTO public.hub_memberships (hub_id, operator_id)
-- VALUES ('<HUB_UUID>', '<AUTH_USER_UUID>')
-- ON CONFLICT (hub_id, operator_id) DO NOTHING;
