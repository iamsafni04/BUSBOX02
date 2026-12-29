# Ahamed — Admin Portal Status (`admin.busbox.lk`)

- **Role:** Team Lead & Admin Portal Owner
- **Portal Folder:** `apps/admin` (Local port `3001`)
- **Shared Ownership:** `packages/ui`, `packages/database`, `AGENTS.md`, `university-documents/`
- **Git Branch:** `feat/ahamed-admin`

## Current Implemented Features
- Monorepo workspace setup (`apps/admin..bus`, `packages/ui`, `packages/database`) on `iamsafni04/BUSBOX02`.
- Shared Light Red & White Design System (`@busbox/ui`) matching finalized Figma `00 — Design System (Shared)`.
- Complete interactive **Admin Portal (`apps/admin`)** implementing all 14 Figma screens:
  1. `01 — Admin Login` & `02 — Admin Forgot Password` (with unified `BackIconButton` + `CustomerCareButton`)
  2. `03 — Admin Home Dashboard` (5 parcel pipeline KPIs + interactive Sri Lanka Live Map with directional 3D Red Buses + live GPS movement simulator + urgent accident alerts)
  3. `04 — Admin Hubs Management` (+ Add Hub modal & load tracking)
  4. `05 — Admin Customers & Ban` (one-click Ban / Unban moderation)
  5. `06 — Admin Users & Roles` (+ Create Bus Management / Hub Operator / Support staff roles)
  6. `07 — Admin Buses & Routes` (+ Add Bus & + Add Route modals)
  7. `08 — Admin Parcels Management` (search & 6-stage lifecycle filter)
  8. `09 — Admin Accounts & Payments` (Conductor Revenue, Pay Conductors & Release COD Customer Payouts)
  9. `10 — Admin Complaints, Accidents & Care` (urgent road accident response, complaints & care desk)
  10. `11 — Admin Pricing & Tariffs` (editable tariff rules + live multi-leg booking fare calculator)
  11. `12 — Admin Live Map (Full)` (full Sri Lanka corridor map + bus telemetry inspector)
  12. `13 — Admin Reports & Analytics` (corridor revenue bars + real CSV export)
  13. `14 — Admin System Settings` (QR HMAC enforcement, OTP expiry, accident alert toggles)

## Ordered Feature & Integration Log
- `#001` — Initialized clean React + Vite + TypeScript + Tailwind monorepo (`iamsafni04/BUSBOX02`) with `main`, `dev`, 5 member branches, `@busbox/ui`, `@busbox/database`, and 5 portal starters.
- `#002` — Built full interactive Admin Portal frontend (`apps/admin`) covering all 14 Figma screens, directional Sri Lanka Live Map, action modals, and frontend-first service layer (`apps/admin/src/services/adminData.ts`).
- `#003` — Added additive Supabase SQL migration (`supabase/migrations/20261225_01_admin_and_shared_api.sql`) extending the 26 existing team tables with `bus_operators`, `pricing_rules`, `settlements`, `audit_logs` and Admin RLS policies; built shared Node.js + Express + TypeScript API (`apps/api` on `:4000`) with Supabase Auth, RBAC, HMAC-SHA256 QR/OTP security, idempotent server payment verification, and connected `apps/admin/src/services/adminApi.ts`.
- `#004` — Removed remaining dummy/fallback data across Admin, Hub, and Bus portals, aligned Hub booking lookups with Customer Portal `CUSTOMER_PORTAL` bookings and live OTP delivery writes, implemented the 5 shared Conductor REST API endpoints (`/api/v1/me/trips`, `/api/v1/me/pickups/lookup`, `/api/v1/handling-events`, `/api/v1/me/trips/current/hub-receive`, `/api/v1/me/trips/current/onboard`) with idempotent custody transitions and server-calculated commissions, and verified 10/10 cross-portal E2E tests against live Supabase.
- `#005` — Merged `origin/feat/amna-hub` (modular hub services, camera QR scanner, clickable profile layout, atomic hub RPCs) and `origin/feat/zuha-customer` (Supabase Realtime tracking and notifications) into `dev`, preserved both Realtime and KYC verification badges in Customer Portal, restored cross-portal `CUSTOMER_PORTAL` booking visibility and role-scoped RLS guards in `apps/hub/HUB_BACKEND_SETUP.sql`, and re-verified 10/10 live cross-portal E2E tests.
- `#006` — Integrated real OpenStreetMap (`leaflet`) with 1,170 verified OSRM Sri Lankan highway road coordinates (`packages/ui/src/data/sriLankaRoads.ts`, `SriLankaOsmMap.tsx`) across Admin, Customer, Hub, and Bus portals with `trip_locations` GPS telemetry; wired Admin-only staff login provisioning (`hub_memberships`, `bus_operators`, `staff_registrations`) with strict role-scoped authentication across Hub (`:3003`), Bus Management (`:3005`), and Conductor (`:3004`).
- `#007` — Added dedicated **Bus Management** (`BusManagementPage.tsx`) and **Conductors** (`ConductorsPage.tsx`) screens to the Admin sidebar, upgraded `POST /api/v1/admin/hubs` and `AddHubModal` to atomically provision Hub Operator email/password logins alongside regional hubs, removed all remaining pre-filled dummy values across Admin modals/tables, and verified all 3 staff provisioning flows live against Supabase.
- `#008` — Synced and merged latest teammate pushes into `dev` (`origin/Bus-Management-Atheef`, `origin/feat/amna-hub`, `origin/feat/zuha-customer`), resolved Hub merge conflicts and installed `qrcode`, fixed Hub Profile & Dashboard to dynamically resolve each signed-in operator's `hub_memberships` assigned hub instead of falling back to hardcoded Colombo text, updated Conductor `/api/v1/me/pickups/lookup` & `/api/v1/me/trips/current/hub-receive` for live parcel descriptions and hub handovers, and verified all 8 workspace typechecks/builds and live cross-portal checks.
- `#009` — Synced latest `origin/dev` (Atheef PR `#9` depot & island-wide map updates) and merged `origin/feat/amna-hub` (hub-filtered parcel views, awaiting drop-offs panel, clickable KPIs) and `origin/feat/hamsa-conductor` (phases 8–14: GPS tracking, verified roadside delivery, hub dispatch handover, incidents, revenue statement, support center) cleanly into `dev`; implemented all matching Conductor Phase 8–14 REST API routes in `apps/api/src/modules/conductor/conductorRoutes.ts`.
- `#010` — Wiped all transactional, test, and sample entries from shared Supabase while preserving Admin login (`ahamed@busbox.lk`), active `pricing_rules`, and SLTB reference data (`bus_reference_v1` + 109 SLTB Depot `bus_operators`); removed all remaining fake/demo seed entries across Shared API (`sharedRoutes.ts`), Conductor services, Bus `fleet.ts`, and Hub input placeholders.
- `#011` — Prepared BusBox Shared API (`apps/api`) for Cloudflare runtime deployment (`src/app.ts`, `src/worker.ts` using `cloudflare:node` `httpServerHandler`, lazy `process.env` getters, CORS support for `*.pages.dev` & `*.workers.dev`, and `scripts/build-worker.mjs`) and connected all 6 BusBox apps (`api`, `admin`, `customer`, `hub`, `conductor`, `bus`) on `dev` to live Cloudflare deployments.
- `#012` — Generated structured Sri Lanka Province → District → City/Place dataset from `LK.txt` (`apps/admin/src/data/sriLankaLocations.json` & `.ts`, 9 provinces, 24 districts, 1,837 places) and wired cascading & searchable dropdowns (`SriLankaLocationPicker.tsx`) across `AddHubModal`, `AddRouteModal` (Origin, Destination & ordered Stop picker), `CreateRoleUserModal`, and `HubsPage` province filter.
