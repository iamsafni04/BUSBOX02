-- BusBox Shared Database Migration: Admin Governance & Unified API Extensions
-- Safe, additive migration built ON TOP OF the 26 existing team tables:
--   hubs, parcels, parcel_events, complaints, profiles, hub_memberships, buses,
--   routes, route_stops, trips, trip_assignments, orders, payment_attempts,
--   parcel_legs, handling_events, hub_receipts, delivery_verifications,
--   exceptions, commissions, penalties, breakdown_reports, notifications,
--   trip_locations, customer_profiles, customer_saved_locations, bus_timetable_entries.
--
-- NEVER drops or recreates existing tables or teammate RLS policies.

BEGIN;
SET LOCAL search_path = public, pg_catalog;

-- 1. Verify expected shared base tables exist before extending them.
DO $verify$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'profiles'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'hubs'
  ) THEN
    RAISE EXCEPTION 'Run the base Hub and Core BusBox migrations before applying Admin extensions.';
  END IF;
END $verify$;

-- 2. Additive metadata columns on existing hubs & profiles tables (preserves existing data).
ALTER TABLE public.hubs
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT 'Colombo',
  ADD COLUMN IF NOT EXISTS province text NOT NULL DEFAULT 'Western',
  ADD COLUMN IF NOT EXISTS manager_name text NOT NULL DEFAULT 'Assigned Hub Lead',
  ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '+94 11 000 0000',
  ADD COLUMN IF NOT EXISTS daily_capacity integer NOT NULL DEFAULT 100 CHECK (daily_capacity > 0),
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Maintenance'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS ban_reason text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- 3. New Admin Table 1: Bus Operators (approval & governance over fleet companies)
CREATE TABLE IF NOT EXISTS public.bus_operators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  registration_no text UNIQUE,
  phone text NOT NULL DEFAULT '+94 11 000 0000',
  approval_status text NOT NULL DEFAULT 'PENDING'
    CHECK (approval_status IN ('PENDING', 'APPROVED', 'SUSPENDED')),
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. New Admin Table 2: Pricing Rules (shared tariff config for Customer quotes & Conductor commissions)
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

-- 5. New Admin Table 3: Settlements (Conductor payouts & COD customer payouts with duplicate protection)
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

-- 6. New Admin Table 4: Audit Logs (immutable record of Admin & critical custody/payment actions)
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

-- 7. Reusable helper to verify active Admin role inside PostgreSQL RLS policies.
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

-- 8. Row Level Security on the 4 new Admin tables (existing 26 tables remain untouched).
ALTER TABLE public.bus_operators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.bus_operators FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.pricing_rules FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.settlements FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.audit_logs FROM PUBLIC, anon, authenticated;

-- Pricing rules can be read by signed-in portals (for booking quotes), modified only by Admin.
GRANT SELECT ON public.pricing_rules TO authenticated;
DROP POLICY IF EXISTS "authenticated_read_active_pricing" ON public.pricing_rules;
CREATE POLICY "authenticated_read_active_pricing" ON public.pricing_rules
  FOR SELECT TO authenticated
  USING (active = true OR public.is_busbox_admin());

-- Admin policies for managing the 4 new governance tables via authenticated sessions.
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

-- Seed default pricing rule if not already present (values stored in minor LKR cents: 45000 = LKR 450).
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
