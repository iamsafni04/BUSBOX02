-- BusBox Shared Synthetic Seed Data (Idempotent — safe to re-run in dev/staging)
-- Enriches the 5 Sri Lankan regional hubs and seeds shared sample settlement/parcel records
-- so all 5 portals (Admin, Customer, Hub, Conductor, Bus) reference identical Hub codes & IDs.

BEGIN;

-- 1. Upsert the 5 shared regional hubs with complete operational metadata.
INSERT INTO public.hubs (code, name, city, province, manager_name, phone, daily_capacity, status)
VALUES
  ('CMB-01', 'Colombo Central Hub', 'Colombo', 'Western', 'Amna Perera', '+94 11 245 8810', 180, 'Active'),
  ('KDY-01', 'Kandy Central Hub', 'Kandy', 'Central', 'Dilshan Bandara', '+94 81 223 4190', 110, 'Active'),
  ('BCO-01', 'Batticaloa Transfer Hub', 'Batticaloa', 'Eastern', 'Fathima Nizar', '+94 65 222 7045', 95, 'Active'),
  ('JAF-01', 'Jaffna North Hub', 'Jaffna', 'Northern', 'Karthik Rajan', '+94 21 221 9302', 90, 'Active'),
  ('GLE-01', 'Galle Southern Hub', 'Galle', 'Southern', 'Tharindu Silva', '+94 91 224 5108', 80, 'Active')
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  city = EXCLUDED.city,
  province = EXCLUDED.province,
  manager_name = EXCLUDED.manager_name,
  phone = EXCLUDED.phone,
  daily_capacity = EXCLUDED.daily_capacity,
  status = EXCLUDED.status;

-- 2. Ensure default pricing rule exists.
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

-- 3. Seed one shared end-to-end synthetic parcel (Colombo -> Batticaloa -> Jaffna) for cross-portal testing.
INSERT INTO public.parcels (
  id,
  booking_number,
  sender_name,
  receiver_name,
  origin_hub,
  destination_hub,
  bus_number,
  handover_status,
  parcel_status,
  source,
  list_type
)
VALUES (
  'BBX-2026-8412',
  'BBX-2026-8412',
  'Lanka Textile Traders',
  'Northern Hardware Co.',
  'CMB-01',
  'JAF-01',
  'NP-GA-2104',
  'IN_TRANSIT',
  'IN_TRANSIT',
  'customer',
  'hub'
)
ON CONFLICT (id) DO NOTHING;

-- 4. Seed initial pending settlements for Admin finance verification.
INSERT INTO public.settlements (
  category,
  recipient_name,
  reference,
  parcels_count,
  amount_minor,
  status
)
VALUES
  ('CONDUCTOR_PAYOUT', 'Saman Kumara (WP-ND-4521)', 'PAY-COND-401', 48, 1840000, 'PENDING'),
  ('CONDUCTOR_PAYOUT', 'Ramesh Selvam (NP-GA-2104)', 'PAY-COND-402', 36, 1420000, 'PENDING'),
  ('COD_CUSTOMER_PAYOUT', 'Lanka Textile Traders (Pvt) Ltd', 'COD-SETTLE-881', 9, 4850000, 'PENDING'),
  ('COD_CUSTOMER_PAYOUT', 'Northern Hardware & Spares', 'COD-SETTLE-879', 5, 2420000, 'PAID')
ON CONFLICT (reference) DO NOTHING;

COMMIT;
