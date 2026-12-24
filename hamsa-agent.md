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
