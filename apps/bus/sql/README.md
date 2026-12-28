# BusBox Bus Management | Atheef

## Team review only

The shared project already has the reference snapshot, bus schema and pending depot registrations. The latest report showed 109 matched, 109 pending and 0 linked. Do not rerun installation scripts on the team project. Use 12-depot-readiness.sql for a read-only check. The team admin reviews pending operators in the Bus portal using a real ADMIN login. Review public access before entering real trip or location data.

For local setup see ../LOCAL-DEMO.md. Keep .env.local, server keys and generated credentials out of Git. The SQL review ZIP is a snapshot. Use the individual SQL files here for current versions.

## Fresh staging environments only

The part4-install.sql file combines 05 and 06. Choose one installation path. The rehearsal rolls back. Use either part4-reference-only.sql or 09-reference.sql for the same directory. SQL 11 changes bus write permissions and is required by the current fleet screen. Never run tests/fixture.sql or tests/staff.sql on a shared instance.

1. Apply the shared Admin migration first in staging. Confirm bus_operators.profile_id and approval_status exist. Only APPROVED companies may use operator features. Compare the shared schema with 04-atheef-bus-review.sql. Confirm parcel_legs.trip_id, breakdown_reports and trip_locations exist and the approved profile roles match.
2. Resolve public access with Ahamed and Hamsa before enabling production dispatch. The supplied export allows anonymous reads of buses, trips, assignments and locations. Operator filtering in the UI does not secure those endpoints. Review profile role and active column grants too. Keep customer tracking limited to authorized journeys.
3. Review 05-atheef-bus-management.sql once for fleet permissions and timetable storage. Skip 03-draft.sql. Review 06-bus-dispatch.sql next for the depot directory, operator functions and workshop holds. Both commit. They do not replace existing read policies. Restrict function ownership to a trusted migration role. Use bus_assign as the only operator scheduling path.
4. The administrator provisions individual Auth accounts and verifies matching active profiles. One designated BUS_OPERATOR per depot is supported. Do not share passwords or send them to the group. Each registered CONDUCTOR needs a confirmed depot link. Populate 07-depot-link.sql with trusted UUIDs and depot details once per link. No email-based auto-promotion. A depot is separate from a parcel hub.
5. For verified schedules use 08-timetable-import.sql once per directional service and date range. ISO weekday 1 is Monday. Enter the source URL, confirmed effective dates and next-day offset. The EX-1-1 examples are historical references only. Source https://ntc.gov.lk/timetable/Matara%20-%20Maharagama%20Panal.pdf
6. Test two depot accounts, a conductor, a customer, an inactive user and an admin on staging before deployment. Confirm anonymous, cross-depot and inactive requests cannot mutate records. Take a restorable backup before deployment.

## Directory and dispatch

Run 09-reference.sql separately for the public-source snapshot. It stores 1,837 GeoNames postal locations, 109 SLTB directory entries, five NTC route references and 200 historical direction/day/time records. It can be repeated without duplicating identical records. The web directory uses a bundled copy. Run 10-verify.sql after 06 and 09. These records do not create operator accounts, real vehicles or active services.

If an earlier 05 or 06 was applied, compare policies and signatures in staging before proceeding. These scripts are for a fresh bus module only. Never run old drafts alongside them. Confirm the shared trip status constraints allow SCHEDULED, ON_ROUTE, COMPLETED and CANCELLED. Leave the team's Realtime publication alone.

For a fixed destination, the administrator inserts a verified routes.id and bus_depots.operator_id into public.bus_route_targets(route_id,destination_id). Unmapped routes require an explicit receiving depot at dispatch. The sixth bus_assign argument is p_destination. The sender confirms physical departure and the recipient confirms arrival via bus_transfer_step. No automatic handover at ETA. Linked parcel journeys require completion by the shared workflow before receipt. Resolve open incidents first. Home registration and admin ownership counts remain unchanged. Coordinate other writers to prevent status changes outside this flow.

## Shared integration

- Bus Management calls bus_assign to create trips and trip_assignments together. The authenticated operator must own the route and have current custody of the bus. Overlapping active bookings for either resource are rejected. Cancelled rows stay in history. Trips with parcels or GPS cannot be cancelled using bus_cancel.
- The conductor app must read its own trip_assignments.conductor_id = auth.uid() and associated trip_id, skip cancelled trips, obtain phone location permission, and send timestamped fixes only during the assigned trip. The lead must enforce active assignment and trip state on the server. The supplied database export shows no conductor GPS insert policy. No conductor code, account or GPS write policies are changed here.
- Existing trip_locations fields are trip_id, recorded_at, latitude, longitude and heading_deg. Use timezone-aware timestamps and signed heading degrees. Monitor polls every 15 seconds and labels old signals after two minutes. The map link opens OpenStreetMap only on request. Breakdown reports are read-only. Workshop release does not resolve an incident or change parcel state.
- Admin may call bus_admin_overview() with an active ADMIN account to receive counts by depot. No admin UI edits. Replacing an operator or sharing a depot across operators needs a separate ownership migration.
- This package contains no credentials. Rotate the previously disclosed secret with the project owner.

## Operator registration

06 includes private bus_staff records and the bus_roster and bus_save_staff functions. Operators can register, edit and deactivate their own records. Registration does not grant access to Supabase Auth. After checking the staff identity, use 07 with v_staff set to the matching bus_staff.id and v_conductor set to the verified conductor profile UUID. A pending record cannot be assigned. Staff edits do not change shared account credentials. Local test identities are created by tests/staff.sql only. Never deploy test fixtures. Photo previews are discarded. The previous 06 cannot be rerun over an existing installation.

## Batch setup after the BT pilot
Run node apps/bus/tests/setup-all.cjs --preview from the project root. Review local-depot-logins.csv and verify team control of the addresses. On a trusted Windows terminal run the same command with --apply and provide a rotated server-only secret at the hidden prompt. Account creation is sequential and resumable. BT is excluded. Existing users are skipped. Unique passwords are Windows-protected under LocalAppData/BusBox for this user and machine. Use --show MK in private for one new account. No emails are sent. Keep the existing BT password.

Run 15-depot-batch.sql as project owner. Review matched, pending and linked totals. Missing identities or conflicting roles need review. Use an active ADMIN profile at /login?backend=supabase and choose Buses, Review depots, select verified rows and Approve and link. Run 12-depot-readiness.sql to verify READY rows. If the team has no ADMIN profile, the team owner must provision one separately.
