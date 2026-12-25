# Hamsa (Hamza) — Conductor Portal Status (`conductor.busbox.lk`)

- **Role:** Conductor Portal Owner
- **Portal Folder:** `apps/conductor` (Local port `3004`)
- **Git Branch:** `feat/hamsa-conductor`

## Current Implemented Features
- Clean Conductor Portal starter shell wired to `@busbox/ui` (Light Red & White theme, sidebar, unified top bar, floating Customer Care button).
- Credential-free sign-in for the local Conductor demo.
- Dashboard assignment and stop schedule for the Colombo → Batticaloa demo trip.
- Receive by Customer with reference lookup, simulated QR capture, confirmation, receive history, and dashboard parcel counts.
- Receive by Hub with batch scan validation and confirmed transfers into bus custody.
- Onboard Parcels and Parcel Value share the same demo inventory and capacity figures as the dashboard.

## Target Figma Screens (`04 — Conductor Portal`)
1. Conductor Sign In, Forgot Password & Reset Password
2. Conductor Dashboard & Assigned Trip Stops Details
3. Receive by Customer (+ QR Scan & Capture modals)
4. Receive by Hub (Batch QR scan)
5. Dispatch by Customer (Reference, Confirm Receiver, Verify OTP, Scan Receiver Bill QR, Success)
6. Dispatch by Hub (Batch handover scan)
7. Onboard Parcels, On-board Parcel Value & Delivered History
8. Revenue & View Transactions
9. Breakdown Reporting, Complaints, Notifications, Settings & Account

## Shared Requests for Lead (Ahamed)
- Phase 07: GET /v1/me/trips/current/onboard must authorize the active conductor and return {manifest: null} or {manifest: {tripId, conductorId, parcelCapacity, parcels}}. Include all active items with tripId, reference, status, receivedAt, description, dropLocation and integer LKR valueMinor.
- Phase 06: authenticated GET /v1/me/trips/current/hub-receive returns {manifest: null} or the current assigned hub manifest matching hubReceiveService.ts. Scope by active conductor, trip and source hub server-side. Only hub staff can change this handover.
- Phase 05: provide authenticated POST /v1/me/pickups/lookup (bookingNumber or qrToken) and POST /v1/handling-events (PICKUP). Match pickupService.ts, enforce assignment, payment, capacity, version and idempotency atomically; update custody and dashboard counts.
- For the reported four-table project, review [existing-project additions](apps/conductor/sql/existing-project-additions.sql) INSTEAD of the fresh schema. Check existing table RLS, mapping of parcel_events to custody actions, and missing parcel weight/value, custody, version and complaint author fields before integration.
- Phase 04 proposal: confirm `GET /v1/me/trips?scope=current` under VITE_API_BASE_URL. Verify the bearer token, active conductor role and assignment server-side. Return `{currentTrip: null}` or the [dashboard response](apps/conductor/src/services/dashboardService.ts). Include ordered stop times (plannedAt/departedAt in UTC), current location if available, trip-specific counts and totalParcelValueMinor. The initial SQL proposal lacks per-trip stop times.
- Phase 03 needs a Supabase Auth test user with an active CONDUCTOR profile (id = Auth user ID), authenticated SELECT on the user's own profile, and a recovery email template containing {{ .Token }}. Confirm these on staging before live testing.
- Review [the shared schema proposal](apps/conductor/sql/shared-schema-proposal.sql) against the intended staging project and any non-public schemas. Adopt through the shared migration history after review. Confirm profile provisioning, trusted API grants, hub-only writes, and scoped portal access before integration.
- Enforce hub-only additions to the bus manifest in the shared API. Conductors should have read-only access on Receive by Hub.
- Authorize only assigned hub staff to confirm hub dispatches in the shared API and coordinate the Hub Portal action with Amna.

## Ordered Feature & Integration Log
- `#001` — Starter portal shell initialized by Team Lead; ready for Conductor Portal frontend implementation.
- `#002` — Added the dashboard and assigned trip stop schedule. Implemented customer pickup from booking lookup or simulated QR scan through `PICKED_UP_ROADSIDE`, with duplicate protection and updated onboard counts. Verified the flow on localhost:3004.
- `#003` — Added Receive by Hub. The demo rejects invalid and duplicate scans and moves parcels to `IN_TRANSIT` after batch confirmation. Verified the dashboard count and persistence on localhost:3004.
- `#004` — Added Onboard Parcels and Parcel Value. Confirmed customer and hub receipts update the inventory, remaining capacity, and declared value across both pages and the dashboard. Verified the totals and mobile navigation on localhost:3004.
- `#005` — Added email and password fields to the local sign-in preview. Verified validation, dashboard navigation, sign-out, recovery access, and development-only access on localhost:3004 and in the local production preview.
- `#006` — Removed Report breakdown and View onboard parcels links from the dashboard only.
- `#007` — Removed the separator dot from the dashboard location label.
- `#008` — Made Receive by Hub read-only for conductors. Kept dispatch scanning and existing receipt history.
- `#009` — Made Dispatch by Hub read-only too. Retained manifest history and customer dispatch.
- `#010` — Moved delivery revenue, penalties and net revenue into separate cards above the successful deliveries table.
- `#011` — Removed “Ongoing” from the dashboard location label.
- `#012` — Added a development-only Supabase Auth connectivity check using the local publishable key. Sign-in and parcel data remain in preview mode.
- `#013` — Tested the read-only Phase 02 schema inventory on local PostgreSQL fixtures. Shared schema verification awaits signed-in SQL Editor access.
- `#014` — Hamsa reported zero visible public base tables. Tested a 22-table proposal on isolated PostgreSQL with simulated Auth roles. All tables enabled RLS, and the test user could see only its own profile. No staging changes applied.
- `#015` — Replaced preview login with Supabase Auth REST sign-in, active conductor profile verification, short-lived sessions, logout and emailed-code password recovery. Type check and build passed. Mock browser tests covered protected routes, wrong role, inactive account, valid login, reload, sign-out and recovery. Staging verification is pending; operational data is still simulated.
- `#016` — Fixed the password reset redirect and checked recovery from guest and account pages with simulated responses. All 16 protected pages loaded in the mock session. Live Auth health returned 200, but the profiles endpoint returned PGRST205; real login remains blocked.
- `#017` — Added dashboard and stop schedule API reads, capacity and LKR conversion, preview labels and retry states. Tested denied access, empty assignment, wrong conductor and a valid first stop with simulated browser responses. Live API verification pending.
- `#018` — Tested 19 additional tables locally with the supplied four-table layout and text parcel IDs. Existing sample rows survived; no cloud migration applied.
- #019 - Added customer booking and hardware QR lookup, eligibility review and confirmed roadside receipts. Live integration pending shared endpoints.
- `#020` — Documented the [19 conductor SQL additions](./apps/conductor/sql/conductor-tables.md) separately from the four existing team tables.
- `#021` — Added read-only Receive by Hub API view with refresh, custody checks and no live demo fallback. Shared endpoint and live testing pending.
- `#022` — Added onboard inventory API reads, capacity checks and destination filters shared between parcel and value views. Live endpoint verification pending.
