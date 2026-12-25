# BusBox Shared Supabase Database (`supabase/`)

All 5 BusBox portals (`admin`, `customer`, `hub`, `conductor`, `bus`) and the shared Express API (`apps/api`) connect to **one shared Supabase PostgreSQL database** (`public` schema).

## Complete Shared Table Inventory (30 Tables + 2 Storage Buckets)

### Already Applied by Teammates (26 Tables + 2 Buckets — Preserved Intact)
- **Hub Base (4):** `hubs`, `parcels`, `parcel_events`, `complaints`
- **Core Operations (19):** `profiles` (`busbox_role`), `hub_memberships`, `buses`, `routes`, `route_stops`, `trips`, `trip_assignments`, `orders`, `payment_attempts`, `parcel_legs`, `handling_events`, `hub_receipts`, `delivery_verifications`, `exceptions`, `commissions`, `penalties`, `breakdown_reports`, `notifications`, `trip_locations`
- **Customer Extensions (2 + 2 Buckets):** `customer_profiles`, `customer_saved_locations`, buckets `kyc-documents` & `parcel-photos`
- **Bus Timetable (1):** `bus_timetable_entries`

### Added by Admin Governance Migration (4 Tables)
Run `supabase/migrations/20261225_01_admin_and_shared_api.sql` in **Supabase Dashboard → SQL Editor** once:
1. `bus_operators` — Partner bus company approvals (`PENDING` / `APPROVED` / `SUSPENDED`)
2. `pricing_rules` — Shared base fare, per-kg rate, transfer fee, COD & conductor commission percentages
3. `settlements` — Conductor commission payouts & COD customer payouts with unique references
4. `audit_logs` — Immutable audit trail for admin, payment, and custody actions

Then run `supabase/seed.sql` to populate hub metadata, default tariff rules, and shared synthetic test records (`CMB-01`, `KDY-01`, `BCO-01`, `JAF-01`, `GLE-01`, `BBX-2026-8412`).
