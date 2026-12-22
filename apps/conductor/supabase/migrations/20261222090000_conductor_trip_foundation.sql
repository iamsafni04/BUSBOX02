-- Conductor trip foundation for the local integration database.
create table public.conductor_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (btrim(display_name) <> '')
);

create table public.buses (
  id uuid primary key default gen_random_uuid(),
  registration text not null unique check (btrim(registration) <> ''),
  parcel_capacity integer not null check (parcel_capacity > 0)
);

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (btrim(code) <> ''),
  name text not null check (btrim(name) <> '')
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  trip_number text not null unique check (btrim(trip_number) <> ''),
  bus_id uuid not null references public.buses (id),
  route_id uuid not null references public.routes (id),
  scheduled_departure_at timestamptz not null,
  status text not null default 'SCHEDULED'
    check (status in ('SCHEDULED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED'))
);

-- Snapshot stops per trip so changes to a route do not rewrite trip history.
create table public.trip_stops (
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_order integer not null check (stop_order > 0),
  stop_name text not null check (btrim(stop_name) <> ''),
  scheduled_stop_at timestamptz not null,
  actual_stop_at timestamptz,
  primary key (trip_id, stop_order)
);

-- Staff provision the profile and assign the trip. The browser may only read them.
create table public.trip_assignments (
  trip_id uuid not null references public.trips (id) on delete cascade,
  conductor_id uuid not null references public.conductor_profiles (user_id),
  assigned_at timestamptz not null default now(),
  primary key (trip_id, conductor_id)
);

create index trip_assignments_conductor_idx on public.trip_assignments (conductor_id, trip_id);
create index trips_bus_idx on public.trips (bus_id);
create index trips_route_idx on public.trips (route_id);

alter table public.conductor_profiles enable row level security;
alter table public.buses enable row level security;
alter table public.routes enable row level security;
alter table public.trips enable row level security;
alter table public.trip_stops enable row level security;
alter table public.trip_assignments enable row level security;

revoke all on public.conductor_profiles, public.buses, public.routes, public.trips,
  public.trip_stops, public.trip_assignments from public, anon, authenticated;
grant select on public.conductor_profiles, public.buses, public.routes, public.trips,
  public.trip_stops, public.trip_assignments to authenticated;

create policy "Conductors read their own profile"
on public.conductor_profiles for select to authenticated
using (user_id = (select auth.uid()));

create policy "Conductors read their own assignments"
on public.trip_assignments for select to authenticated
using (conductor_id = (select auth.uid()));

create policy "Conductors read assigned trips"
on public.trips for select to authenticated
using (exists (
  select 1 from public.trip_assignments assignment
  where assignment.trip_id = trips.id
    and assignment.conductor_id = (select auth.uid())
));

-- These checks use the trip read policy to apply the same assignment rule.
create policy "Conductors read stops on visible trips"
on public.trip_stops for select to authenticated
using (exists (select 1 from public.trips trip where trip.id = trip_stops.trip_id));

create policy "Conductors read buses on visible trips"
on public.buses for select to authenticated
using (exists (select 1 from public.trips trip where trip.bus_id = buses.id));

create policy "Conductors read routes on visible trips"
on public.routes for select to authenticated
using (exists (select 1 from public.trips trip where trip.route_id = routes.id));
