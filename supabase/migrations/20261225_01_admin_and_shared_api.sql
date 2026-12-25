-- BusBox Admin-Only Supabase Migration (Run ONCE by Ahamed in Supabase SQL Editor)
-- Built cleanly ON TOP OF the 26 tables + 2 Storage buckets already run by teammates.
-- Does NOT drop, recreate, or duplicate any existing teammate table.

BEGIN;
SET LOCAL search_path = public, pg_catalog;

-- 1. Guard check: ensure base shared tables already exist before extending.
DO $verify$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'profiles'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'hubs'
  ) THEN
    RAISE EXCEPTION 'Base BusBox tables (hubs, profiles) must exist before running the Admin migration.';
  END IF;
END $verify$;

-- 2. Extend existing public.hubs with Admin operational metadata (additive only).
ALTER TABLE public.hubs
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT 'Colombo',
  ADD COLUMN IF NOT EXISTS province text NOT NULL DEFAULT 'Western',
  ADD COLUMN IF NOT EXISTS manager_name text NOT NULL DEFAULT 'Assigned Hub Lead',
  ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '+94 11 000 0000',
  ADD COLUMN IF NOT EXISTS daily_capacity integer NOT NULL DEFAULT 100 CHECK (daily_capacity > 0),
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Maintenance'));

-- 3. Extend existing public.profiles with OTP phone, NIC, address, and Admin KYC verification status.
-- New customers default to 'UNVERIFIED' until reviewed and approved by Admin.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS nic_number text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'REJECTED')),
  ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS ban_reason text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- Existing non-customer staff accounts provisioned by Admin are marked VERIFIED.
UPDATE public.profiles
SET verification_status = 'VERIFIED'
WHERE role <> 'CUSTOMER' AND verification_status = 'UNVERIFIED';

-- 4. New Admin Table 1: Staff Registrations (Sri Lankan government & KYC details for Hub, Conductor & Bus Management)
-- Only Admin creates Hub Operators, Conductors, and Bus Management operators with login email, initial password,
-- OTP phone number, NIC, NTC conductor license / route permit, and Business Registration details.
CREATE TABLE IF NOT EXISTS public.staff_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.busbox_role NOT NULL CHECK (role IN ('ADMIN', 'HUB_OPERATOR', 'CONDUCTOR', 'BUS_OPERATOR')),
  nic_number text NOT NULL,
  otp_phone text NOT NULL,
  address text NOT NULL,
  ntc_license_no text,
  license_expiry_date date,
  employee_code text,
  company_name text,
  br_number text,
  ntc_permit_no text,
  emergency_phone text,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. New Admin Table 2: Bus Operators (fleet company approval & registration governance)
CREATE TABLE IF NOT EXISTS public.bus_operators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  registration_no text UNIQUE,
  ntc_permit_no text,
  phone text NOT NULL DEFAULT '+94 11 000 0000',
  approval_status text NOT NULL DEFAULT 'PENDING'
    CHECK (approval_status IN ('PENDING', 'APPROVED', 'SUSPENDED')),
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. New Admin Table 3: Pricing Rules (shared tariff & commission rules across all 5 portals)
CREATE TABLE IF NOT EXISTS public.pricing_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE DEFAULT 'DEFAULT',
  base_fare_minor bigint NOT NULL DEFAULT 45000 CHECK (base_fare_minor >= 0),
  rate_per_kg_minor bigint NOT NULL DEFAULT 14000 CHECK (rate_per_kg_minor >= 0),
  transfer_hub_fee_minor bigint NOT NULL DEFAULT 18000 CHECK (transfer_hub_fee_minor >= 0),
  roadside_pickup_fee_minor bigint NOT NULL DEFAULT 12000 CHECK (roadside_pickup_fee_minor >= 0),
  cod_commission_bps integer NOT NULL DEFAULT 250 CHECK (cod_commission_bps BETWEEN 0 AND 10000),
  conductor_share_bps integer NOT NULL DEFAULT 1800 CHECK (conductor_share_bps BETWEEN 0 AND 10000),
  active boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. New Admin Table 4: Settlements (Conductor payouts & COD customer settlements)
CREATE TABLE IF NOT EXISTS public.settlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('CONDUCTOR_PAYOUT', 'COD_CUSTOMER_PAYOUT')),
  recipient_profile_id uuid REFERENCES public.profiles(id),
  recipient_name text NOT NULL,
  reference text NOT NULL UNIQUE,
  parcels_count integer NOT NULL DEFAULT 0 CHECK (parcels_count >= 0),
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID')),
  settled_by uuid REFERENCES public.profiles(id),
  settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_settlements_status_category
  ON public.settlements(status, category);

-- 8. New Admin Table 5: Audit Logs (immutable record of Admin, verification, and payment actions)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id),
  actor_role text NOT NULL DEFAULT 'ADMIN',
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.audit_logs(created_at DESC);

-- 9. Reusable Admin check function for Row Level Security.
CREATE OR REPLACE FUNCTION public.is_busbox_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'ADMIN'
      AND p.active = true
  );
$$;

-- 10. Prevent customers from self-approving verification_status via direct browser updates.
DROP POLICY IF EXISTS "customer_insert_own_profile" ON public.profiles;
CREATE POLICY "customer_insert_own_profile" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role = 'CUSTOMER'
    AND verification_status = 'UNVERIFIED'
  );

DROP POLICY IF EXISTS "customer_update_own_profile" ON public.profiles;
CREATE POLICY "customer_update_own_profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) AND role = 'CUSTOMER')
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role = 'CUSTOMER'
    AND verification_status = (
      SELECT p.verification_status FROM public.profiles p WHERE p.id = (SELECT auth.uid())
    )
  );

-- Allow Admin to read and moderate all profiles & customer KYC details.
DROP POLICY IF EXISTS "admin_manage_profiles" ON public.profiles;
CREATE POLICY "admin_manage_profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_busbox_admin())
  WITH CHECK (public.is_busbox_admin());

DROP POLICY IF EXISTS "admin_read_customer_profiles" ON public.customer_profiles;
CREATE POLICY "admin_read_customer_profiles" ON public.customer_profiles
  FOR SELECT TO authenticated
  USING (public.is_busbox_admin());

-- Allow Admin to view private customer KYC documents (NIC, Selfie, BR) during verification review.
DROP POLICY IF EXISTS "admin_read_kyc_files" ON storage.objects;
CREATE POLICY "admin_read_kyc_files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'kyc-documents'
    AND public.is_busbox_admin()
  );

-- 11. Lock down the 5 new Admin tables with Row Level Security.
ALTER TABLE public.staff_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bus_operators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.staff_registrations FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.bus_operators FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.pricing_rules FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.settlements FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.audit_logs FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.staff_registrations TO authenticated;
DROP POLICY IF EXISTS "admin_manage_staff_registrations" ON public.staff_registrations;
CREATE POLICY "admin_manage_staff_registrations" ON public.staff_registrations
  FOR ALL TO authenticated
  USING (public.is_busbox_admin())
  WITH CHECK (public.is_busbox_admin());

DROP POLICY IF EXISTS "staff_read_own_registration" ON public.staff_registrations;
CREATE POLICY "staff_read_own_registration" ON public.staff_registrations
  FOR SELECT TO authenticated
  USING (profile_id = (SELECT auth.uid()));

GRANT SELECT, INSERT, UPDATE ON public.bus_operators TO authenticated;
DROP POLICY IF EXISTS "admin_manage_bus_operators" ON public.bus_operators;
CREATE POLICY "admin_manage_bus_operators" ON public.bus_operators
  FOR ALL TO authenticated
  USING (public.is_busbox_admin())
  WITH CHECK (public.is_busbox_admin());

DROP POLICY IF EXISTS "bus_operator_read_own_company" ON public.bus_operators;
CREATE POLICY "bus_operator_read_own_company" ON public.bus_operators
  FOR SELECT TO authenticated
  USING (profile_id = (SELECT auth.uid()));

GRANT SELECT, INSERT, UPDATE ON public.pricing_rules TO authenticated;
DROP POLICY IF EXISTS "authenticated_read_active_pricing" ON public.pricing_rules;
CREATE POLICY "authenticated_read_active_pricing" ON public.pricing_rules
  FOR SELECT TO authenticated
  USING (active = true OR public.is_busbox_admin());

DROP POLICY IF EXISTS "admin_manage_pricing_rules" ON public.pricing_rules;
CREATE POLICY "admin_manage_pricing_rules" ON public.pricing_rules
  FOR ALL TO authenticated
  USING (public.is_busbox_admin())
  WITH CHECK (public.is_busbox_admin());

GRANT SELECT, INSERT, UPDATE ON public.settlements TO authenticated;
DROP POLICY IF EXISTS "admin_manage_settlements" ON public.settlements;
CREATE POLICY "admin_manage_settlements" ON public.settlements
  FOR ALL TO authenticated
  USING (public.is_busbox_admin())
  WITH CHECK (public.is_busbox_admin());

GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
DROP POLICY IF EXISTS "admin_read_audit_logs" ON public.audit_logs;
CREATE POLICY "admin_read_audit_logs" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_busbox_admin());

DROP POLICY IF EXISTS "admin_insert_audit_logs" ON public.audit_logs;
CREATE POLICY "admin_insert_audit_logs" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_busbox_admin());

-- 12. Seed default pricing rule (safe if already present).
INSERT INTO public.pricing_rules (
  code,
  base_fare_minor,
  rate_per_kg_minor,
  transfer_hub_fee_minor,
  roadside_pickup_fee_minor,
  cod_commission_bps,
  conductor_share_bps,
  active
)
VALUES ('DEFAULT', 45000, 14000, 18000, 12000, 250, 1800, true)
ON CONFLICT (code) DO NOTHING;

COMMIT;
