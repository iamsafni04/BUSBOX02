-- Local fixtures for trip reads and RLS. Auth rows have no password or sign-in identity.
insert into auth.users (id, aud, role, email) values
  ('f1000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'conductor-one@example.invalid'),
  ('f1000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'conductor-two@example.invalid'),
  ('f1000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'unassigned-user@example.invalid');

insert into public.conductor_profiles (user_id, display_name) values
  ('f1000000-0000-4000-8000-000000000001', 'Local Conductor One'),
  ('f1000000-0000-4000-8000-000000000002', 'Local Conductor Two');

insert into public.buses (registration, parcel_capacity) values ('WP NC-4521', 24), ('NP GA-2104', 20);
insert into public.routes (code, name) values ('CMB-BCO', 'Colombo to Batticaloa'), ('BCO-JAF', 'Batticaloa to Jaffna');

insert into public.trips (trip_number, bus_id, route_id, scheduled_departure_at, status)
select fixture.trip_number, bus.id, route.id, fixture.departure, fixture.status
from (values
  ('BB-T204', 'WP NC-4521', 'CMB-BCO', '2026-12-22 06:30:00+05:30'::timestamptz, 'IN_TRANSIT'),
  ('BB-T205', 'NP GA-2104', 'BCO-JAF', '2026-12-22 08:30:00+05:30'::timestamptz, 'SCHEDULED')
) fixture (trip_number, registration, route_code, departure, status)
join public.buses bus on bus.registration = fixture.registration
join public.routes route on route.code = fixture.route_code;

insert into public.trip_stops (trip_id, stop_order, stop_name, scheduled_stop_at, actual_stop_at)
select trip.id, fixture.stop_order, fixture.stop_name, fixture.planned_at, fixture.actual_at
from (values
  ('BB-T204', 1, 'Colombo', '2026-12-22 06:30:00+05:30'::timestamptz, '2026-12-22 06:35:00+05:30'::timestamptz),
  ('BB-T204', 2, 'Dambulla', '2026-12-22 10:15:00+05:30'::timestamptz, null),
  ('BB-T204', 3, 'Batticaloa', '2026-12-22 16:30:00+05:30'::timestamptz, null),
  ('BB-T205', 1, 'Batticaloa', '2026-12-22 08:30:00+05:30'::timestamptz, null),
  ('BB-T205', 2, 'Jaffna', '2026-12-22 16:45:00+05:30'::timestamptz, null)
) fixture (trip_number, stop_order, stop_name, planned_at, actual_at)
join public.trips trip on trip.trip_number = fixture.trip_number;

insert into public.trip_assignments (trip_id, conductor_id)
select trip.id, fixture.user_id
from (values
  ('BB-T204', 'f1000000-0000-4000-8000-000000000001'::uuid),
  ('BB-T205', 'f1000000-0000-4000-8000-000000000002'::uuid)
) fixture (trip_number, user_id)
join public.trips trip on trip.trip_number = fixture.trip_number;
