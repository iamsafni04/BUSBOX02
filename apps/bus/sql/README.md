# BusBox Bus Management | Atheef

## Team review only

No production SQL has been applied. Use a staging copy first. Read the files separately. Do not paste the entire folder into SQL Editor.

1. Apply the shared Admin migration first in staging. Confirm bus_operators.profile_id and approval_status exist. Only APPROVED companies may use operator features. Compare the shared schema with 04-atheef-bus-review.sql. Confirm parcel_legs.trip_id, breakdown_reports and trip_locations exist and the approved profile roles match.
2. Resolve public access with Ahamed and Hamsa before enabling production dispatch. The supplied export allows anonymous reads of buses, trips, assignments and locations. Operator filtering in the UI does not secure those endpoints. Review profile role and active column grants too. Keep customer tracking limited to authorized journeys.
3. Review 05-atheef-bus-management.sql once for fleet permissions and timetable storage. Skip 03-draft.sql. Review 06-bus-dispatch.sql next for the depot directory, operator functions and workshop holds. Both commit. They do not replace existing read policies. Restrict function ownership to a trusted migration role. Use bus_assign as the only operator scheduling path.
4. The administrator provisions individual Auth accounts and verifies matching active profiles. One designated BUS_OPERATOR per depot is supported. Do not share passwords or send them to the group. Each registered CONDUCTOR needs a confirmed depot link. Populate 07-depot-link.sql with trusted UUIDs and depot details once per link. No email-based auto-promotion. A depot is separate from a parcel hub.
5. For verified schedules use 08-timetable-import.sql once per directional service and date range. ISO weekday 1 is Monday. Enter the source URL, confirmed effective dates and next-day offset. The EX-1-1 examples are historical references only. Source https://ntc.gov.lk/timetable/Matara%20-%20Maharagama%20Panal.pdf
6. Test two depot accounts, a conductor, a customer, an inactive user and an admin on staging before deployment. Confirm anonymous, cross-depot and inactive requests cannot mutate records. Take a restorable backup before deployment.

## Shared integration

- Bus Management calls bus_assign to create trips and trip_assignments together. The authenticated operator must own the route and bus. Overlapping active bookings for either resource are rejected. Cancelled rows stay in history. Trips with parcels or GPS cannot be cancelled using bus_cancel.
- The conductor app must read its own trip_assignments.conductor_id = auth.uid() and associated trip_id, skip cancelled trips, obtain phone location permission, and send timestamped fixes only during the assigned trip. The lead must enforce active assignment and trip state on the server. The supplied database export shows no conductor GPS insert policy. No conductor code, account or GPS write policies are changed here.
- Existing trip_locations fields are trip_id, recorded_at, latitude, longitude and heading_deg. Use timezone-aware timestamps and signed heading degrees. Monitor polls every 15 seconds and labels old signals after two minutes. The map link opens OpenStreetMap only on request. Breakdown reports are read-only. Workshop release does not resolve an incident or change parcel state.
- Admin may call bus_admin_overview() with an active ADMIN account to receive counts by depot. No admin UI edits. Replacing an operator or sharing a depot across operators needs a separate ownership migration.
- This package contains no credentials. Rotate the previously disclosed secret with the project owner.
