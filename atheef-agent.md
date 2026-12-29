# Atheef — Bus Management Status (`bus.busbox.lk`)

- **Role:** Bus Management Portal Owner
- **Portal Folder:** `apps/bus` (Local port `3005`)
- **Git Branch:** `Bus-Management-Atheef`

## Current Implemented Features
- Clean Bus Management starter shell wired to `@busbox/ui` (Light Red & White theme, sidebar, unified top bar, floating Customer Care button).

## Target Figma Screens (`05 — Bus Management`)
1. Operator Login, Forgot Password, Verify Recovery Code & Reset Password
2. Bus Operator Dashboard (Live Sri Lanka Fleet Map with 6 directional buses)
3. Bus Management, Register Bus, Bus Details, Available Buses & Update Availability
4. Schedules & Schedule Details
5. Conductors, Register Conductor & Add New Conductor
6. Routes & Stops + Route Details
7. Trip Assignments, Assign Trip, Assignment Conflict & Hub-wise Assignments (Colombo, Batticaloa, Jaffna, Galle)
8. Buses on Duty & Live Monitoring Corridor Map
9. Breakdown, Maintenance Management & Operator Settings

## Shared Requests for Lead (Ahamed)
- Ahamed, please confirm active BUS_OPERATOR provisioning and review operator-scoped grants and RLS for routes, stops, buses, trips and assignments. Review apps/bus/sql/03-draft.sql for recurring SLTB services before any shared migration.

## Ordered Feature & Integration Log
- `#001` — Starter portal shell initialized by Team Lead; ready for Bus Management frontend implementation.
- `#002` - Added routing, responsive shell and simulated authentication. Typecheck and Vite build passed with portable Rollup.
- `#003` - Added demo dashboard, fleet registration, capacity, schedules, route stops, duty and simulated monitoring. Typecheck and build passed with portable Rollup.
- `#004` - Added roster registration, hub dispatch, trip editing and conflict detection. Vite build passed with portable Rollup.
- `#005` - Implemented incident BR-014, replacement dispatch, workshop and settings. All 30 screen routes checked in Chrome, including mobile overflow checks at 390px. Tested recovery, bus and conductor registration, filtering, edits, conflict, hub dispatch and replacement. Typecheck and build passed with portable Rollup. Demo data resets on refresh. No API or shared package changes.

- #006 – 23 December 2026 – Rebuilt the Bus Management
  frontend using React, TypeScript and Tailwind CSS.
  Implemented the dashboard, navigation, bus registration
  and fleet listing. Added a local Next.js backend,
  PostgreSQL database, Prisma schema, migrations and
  bus registration and listing APIs. Added initial
  Dijkstra route optimization and automatic bus
  assignment algorithms. Frontend typecheck passed.
  Authentication, remaining portal screens and
  verified SLTB route integration are pending.

- #007 – 24 December 2026 – Added Chrome smoke tests for the demo portal.
  All 30 routes passed at 1440px and 390px, including title and horizontal
  overflow checks. Valid and invalid sign-in tests, typecheck and production
  build passed. Run `node apps/bus/tests/portal.cjs` after building with
  Chrome and playwright-core available. Backend integration remains separate.
- #008 – Added a read-only schema check, a published EX-1-1 timetable sample and a rollback-only timetable proposal. No shared database changes.
- #009 – Added a read-only team review query for bus grants, policy conditions and profile role and active column permissions. Production access remains unverified.
- #010 – Reviewed the Supabase metadata export. Proposed 05-atheef-bus-management.sql for fleet, routes, stops and recurring timetables. Ahamed to review existing anonymous fleet, assignment and GPS reads and profile field grants before deployment. No production changes.
- #011 – Added optional Supabase Auth and REST mode for operator sign-in, bus registration, capacity edits, route creation, ordered stops and timetable reads. Typecheck, build, simulated Chrome API tests and 30 demo routes at both widths passed. Live checks need a publishable key, an active operator and reviewed migration 05. Sessions require sign-in after expiry. Dispatch, GPS and other demo features remain separate.
- #012 - Fixed mobile sign-out overlap. Build, typecheck, isolated SQL permissions, mocked operator flows and 30 demo routes passed at 1440px and 390px. Live anonymous checks returned Auth 200, buses 200, routes 401 and timetable 404. Authenticated live writes remain unverified.
- #013 - Added depot-linked registered conductor assignment, atomic conflict checks, cancellation, workshop holds, incident reads, phone GPS polling and admin summary SQL. SQL 04-08 is for team review only. No production changes. Two-depot local PGlite practice app on port 3015 passed desktop/mobile Chrome tests, database tests, typecheck and build. NTC EX-1-1 times are reference only. Ahamed to review public access and depot membership. Hamsa to provide authenticated phone GPS and conductor registration in his portal.
- #014 - Restored the original local UI on port 3005. Login switches between demo and Supabase in the current development tab. Production builds keep the configured backend. Matched the Figma dashboard, fleet and shared header more closely and reused the map and tables for connected data. Verified login, dashboard and fleet screenshots, typecheck, build, 30 desktop/mobile demo routes and local two-depot tests.
- #015 - Integrated team dev 546007f on feat/atheef-bus. Retained Bus Management layouts and team Supabase SDK, enforced approved operator company access in the proposed SQL and sign-in, and added public counts plus a separately labelled EX-1-1 archive. Live by default on port 3005. Team approval and deployment of bus SQL remain pending.

- #016 - Added local directory and depot handover for 109 SLTB entries, 1,837 postal locations, five NTC route references and 200 archived times. Local synthetic fleet on 3016. Typecheck, build, PGlite tests and desktop/mobile Chrome passed, including Colombo to Kandy receipt. Team review SQL 04-10 only. No Supabase deployment.
- #017 - Restored both conductor forms for depot operators on localhost port 3005. Added private staff registration, editing, active status, assignment selection, local identity fixtures and a verified profile link in the staging template. Tested SQL access and desktop/mobile workflows. No shared Auth or conductor portal changes.
- #018 - Added local aliases for 109 depots and fleet admin. SQL 11 replaces direct bus writes with current-depot and admin RPC checks. Network fleet excludes staff data. Existing anonymous access still requires lead review. No shared Auth changes.
- #019 - Added a tab-specific port 3005 selector for local practice and team Supabase. The practice password is blocked before sending a remote login. The readiness export has no matching Auth users for the 109 depot addresses. No production accounts or permissions changed.
- #020 - Bulk depot onboarding skips existing Auth accounts and excludes BT from creation. SQL 15 registers matching tagged identities as pending. Active admins review and link selected depots in the bus fleet screen. Tested 109 synthetic approvals and transaction rollback locally. Live onboarding pending.

- #021 - The shared project has 109 pending depot operators and no linked depots yet. Admin can review selected accounts in the Bus portal. Live operator sign-in, dispatch and conductor GPS still need cross-portal testing. Review anonymous trip and GPS access before entering live data.
- #022 - Integrated dev a83a89c with the depot dashboard, Admin batch review, shared OpenStreetMap corridors, phone positions and password recovery. Bus typecheck, build, database, batch and 30 desktop/mobile routes passed.
- #023 - SQL 16 checks depot links and missing stops. SQL 17 proposes endpoint pairs for four outbound corridors. Confirm MK and KN mappings before deployment. Existing routes stay untouched. Intermediate stops still need operator confirmation.
- #024 - SQL 18 loads stop reference data for five corridors without depot links. Local practice populates seven directions with ordered points. The catalogue identifies historical timing points and candidate towns and keeps them outside live dispatch.
- #025 - Added six fictional conductor examples for Batticaloa, Mattakkuliya and Kandy North. Registered them in local practice using both forms and verified depot visibility and the trip conductor selector on desktop and mobile widths.
- #026 - Fetched team dev and confirmed a83a89c is already in Bus-Management-Atheef. Local practice now creates one named conductor for each of the 109 depots using the existing staff and depot links. Tested every depot selector, repeat initialization and a Colombo–Kandy assignment.
- #027 - Exported the 109 linked practice conductor records and documented the handoff from Bus Management registration and assignment to the Conductor portal's profile-based trip lookup.
- #028 - Added SQL 19 for the private conductor practice catalogue. Verified the 109-row import and rerun in local PostgreSQL. Bus build, typecheck and depot assignment tests passed against the current dev base.
- #029 - Removed fixed passwords from the isolated Bus portal login fixture. The browser test generates its own password per run. Verified sign-in and 30 routes at desktop and mobile widths, plus build and typecheck.
- #030 - Synced team dev at dad69c4. The Bus dashboard and monitoring show an island-wide road map, highlight the recognized depot, reset the view, and link to Google Maps. Verified the Batticaloa map and its hub pins on port 3005.
