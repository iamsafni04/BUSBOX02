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
- Cross-portal check: Customer displays a booking-derived OTP; replace it with the server challenge, and do not treat AT_TRANSFER_HUB as READY_FOR_COLLECTION. API: verify signed QR, filter hub waiting rows by actual assignment, use custody time rather than parcel creation, and calculate next-hub counts from destination legs. Bus practice data is isolated; provide an Auth-linked shared staging assignment. Bus development needs @electric-sql/pglite declared in its workspace.
- Phase 14: add GET /api/v1/me/trips/current/delivered returning {manifest:null} or {manifest:{conductorId,tripId,deliveries:[{tripId,reference,receiverName,deliveryStop,method,deliveredAt,status,revenueMinor}]}}. Only DELIVERED rows; method Dispatch or Hub. Scope hub-receive to assigned legs and source hub (currently includes unrelated hub-ready parcels). Enforce verified delivery on every write path and recheck version, capacity and payment atomically before pickup.
- Phase 13: GET/POST /api/v1/me/support should return a signed-in conductor snapshot per supportCenter.ts. POST must scope READ IDs to the recipient, link COMPLAINT ownership and permitted parcel references, whitelist PROFILE display name/contact phone only (not Auth or OTP identity), persist PREFERENCES and echo requestId from Idempotency-Key plus complaintId on creation. Add complaint ownership, incident time and preference storage where missing.
- Phase 12: add authenticated GET /api/v1/me/revenue returning {conductorId, entries, settlements} as in revenueStatement.ts. Scope to the caller. Include only DELIVER commissions joined to handling events and PENALTY deductions joined to exceptions; return positive LKR minor units, not percentages. Return only the recipient's CONDUCTOR_PAYOUT settlements, separately from earnings.
- Phase 11: add authenticated GET/POST /api/v1/me/trips/current/incidents. GET returns {tripNumber,reports}; POST accepts IncidentDraft with Idempotency-Key and returns {report}. Match incidentService.ts (resolvedAt null while open). Verify current assignment and parcel leg, write breakdown_reports or exceptions, notify dispatch/admin, and preserve custody. Dispatch manages replacement buses, resolution and audited transfers; a report alone must not reassign parcels.
- Phase 10: add authenticated POST /api/v1/me/trips/current/location with {tripNumber, latitude, longitude, headingDeg, recordedAt}. Resolve the unique trip number against the authenticated active ON_ROUTE assignment at write time. Validate ranges and freshness, deduplicate by trip and timestamp, and save to trip_locations (heading_deg nullable, -180 to 180). Return {saved:true, tripNumber, conductorId, recordedAt} only after commit. Limit customer access to current parcel legs and expire stale locations.
- Phase 09: add read-only GET /api/v1/me/trips/current/hub-dispatch. Use the hub-receive manifest envelope scoped to the active conductor, trip and destination hub. Each parcel needs reference, description, tripId, hubId, status, optional unloadedAt and the matching hub_receipts.id / created_at as receiptId / receivedAt (both null until accepted). Return AT_TRANSFER_HUB or READY_FOR_COLLECTION for accepted handovers. Restrict confirmation to authorized hub staff.
- Phase 08: implement authenticated POST /api/v1/me/deliveries/lookup and /confirm per verifiedDelivery.ts. Validate signed bills, trip, leg, roadside eligibility and receiver. Issue a short-lived challenge and send OTP to the registered receiver. Rate-limit attempts; never log OTPs. Reject unverified DELIVER through the generic route. Atomically verify and consume the challenge, check version, update custody, inventory, timeline and earnings once per idempotency key. Return the matching receipt or {status:"REJECTED",reason:"INVALID_OTP"} for a definitive code rejection.
- Phase 07: GET /v1/me/trips/current/onboard must authorize the active conductor and return {manifest: null} or {manifest: {tripId, conductorId, parcelCapacity, parcels}}. Include all active items with tripId, reference, status, receivedAt, description, dropLocation and integer LKR valueMinor.
- Phase 06: authenticated GET /v1/me/trips/current/hub-receive returns {manifest: null} or the current assigned hub manifest matching hubHandoverService.ts. Scope by active conductor, trip and source hub server-side. Only hub staff can change this handover.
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
- `#023` — Matched the five conductor routes in the shared API and configured the local portal for port 4000. Added a development sign-in health notice. Supabase Auth responded; the API reported missing server configuration. Authenticated trip and parcel tests remain pending.
- `#024` — Separated preview dispatch from the server-verified customer handover screen. Live OTP delivery is pending the shared verification endpoints; no fallback to generic DELIVER.
- `#025` — Shared the read-only hub manifest view across both directions. Dispatch distinguishes onboard, unloaded and hub-confirmed parcels. Live dispatch requires the shared endpoint above.
- `#026` — Added opt-in bus GPS updates across conductor pages, with assignment checks and explicit stop. Shared location write endpoint and end-to-end customer verification pending.
- `#027` — Added trip-scoped breakdown and onboard parcel reporting with manual or optional GPS location, receipt checks and open/resolved history. Shared incident API, notifications and replacement coordination pending.
- `#028` — Added delivery earnings, itemized penalties and settlement history, plus a development-only sample statement. Live verification awaits the revenue endpoint.
- `#029` — Added a conductor inbox, complaint history, editable profile and bell preferences with a separate in-memory support preview. Shared support endpoint and authenticated live testing pending.
- `#030` — Phase 14: removed live-mode example delivery history. Run `npm test -w apps/conductor` for offline client checks and `npm run check:integration -w apps/conductor` for shared route and API health preflight. Ten simulated tests passed, 16 protected routes opened with fixtures, both type checks and the portal build passed. Shared API returned 503 without credentials; no live writes or cross-portal sign-off.
- `#031` — Added `npm run dev:team -w apps/conductor` to start missing localhost services with public settings only for unconfigured Customer and Hub. Normalized API v1 URLs, reconciled pickup identifiers and corrected misleading dashboard, inventory and order-charge labels. Five local entry pages rendered; this is not a live transfer test.
- `#032` - Phase 15: synced dev (15/15 shared routes declared). Added optional local CONDUCTOR_ACCESS_TOKEN read checks for trip stops and three parcel manifests. Fixture check, 11 offline tests and typecheck passed. Local API reports Supabase not configured; no authenticated live verification or writes.
- `#033` - Added Windows dev:api with masked server-only input. Verified startup with a dummy credential, then stopped it. Live database health still requires a rotated key.
- `#034` - Replaced PowerShell key capture with hidden Node terminal input. Tested blank and public-key retries and quoted dummy secret startup. Live credentials not verified.
- `#035` - Removed both sample preview links from conductor sign-in; kept password recovery.
- `#036` - Phase 16: added signed-in development dashboard checks for eight read-only API workflows. 13 offline tests, typecheck, production build and database preflight passed. Real session and write workflows remain unverified.
- `#037` - Phase 17: stop GPS on bus reassignment and provide original-trip read-only history after uncertain OTP responses. 15 offline tests, typecheck, production build and API preflight passed. Live GPS, delivery, incident and depot handoff tests pending. Shared request for Ahamed: validate bus identity at GPS write time and make OTP delivery writes atomic with a replayable receipt.
- `#038` - Removed runtime sample routes, local demo receipts, simulated QR intake and fictional Customer Care chat/hotline. Portal now requires the live API. Verified preview redirects, 15 tests, typecheck and build. No shared database changes.
