-- BusBox: draft for Ahamed to review and adopt in the team's migration history.
-- Alternative to the fresh-project draft, NOT a second migration after it.
-- Requires existing public.hubs, parcels, parcel_events and complaints.
-- PostgreSQL 15+. Run once; any name conflict aborts the entire transaction.
-- Does not change their data, columns, grants or RLS. Review their security separately.
-- Browser access is denied except for reading one's own profile. The trusted API
-- must check membership, assignments, payment, capacity and transitions on writes.
BEGIN;
SET LOCAL search_path = public, pg_catalog;

-- Stop before creating anything if this is not the expected project layout.
DO $check$
BEGIN
  IF EXISTS (
    SELECT 1 FROM (VALUES ('hubs','uuid'), ('parcels','text'),
      ('parcel_events','uuid'), ('complaints','text')) AS required(tbl, typ)
    WHERE NOT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_schema = 'public' AND c.table_name = required.tbl
        AND c.column_name = 'id' AND c.data_type = required.typ
    )
  ) THEN
    RAISE EXCEPTION 'Expected the four existing BusBox tables with matching ID types in public.';
  END IF;
END $check$;

CREATE TYPE public.busbox_role AS ENUM
  ('ADMIN','CUSTOMER','HUB_OPERATOR','CONDUCTOR','BUS_OPERATOR');

-- Profiles share the Auth user ID. Only trusted provisioning assigns staff roles.
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  display_name text NOT NULL,
  role busbox_role NOT NULL DEFAULT 'CUSTOMER',
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE hub_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  hub_id uuid NOT NULL REFERENCES hubs,
  operator_id uuid NOT NULL REFERENCES profiles,
  UNIQUE (hub_id, operator_id)
);

-- Routes describe ordered places; trips have a specific departure and assignment.
CREATE TABLE buses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  operator_id uuid NOT NULL REFERENCES profiles,
  plate_number text UNIQUE NOT NULL,
  parcel_capacity integer NOT NULL CHECK (parcel_capacity > 0)
);
CREATE TABLE routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  operator_id uuid NOT NULL REFERENCES profiles, name text NOT NULL,
  UNIQUE (operator_id, name)
);
CREATE TABLE route_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  route_id uuid NOT NULL REFERENCES routes,
  position integer NOT NULL CHECK (position > 0),
  hub_id uuid REFERENCES hubs, roadside_name text,
  CHECK (num_nonnulls(hub_id, roadside_name) = 1),
  UNIQUE (route_id, position)
);
CREATE TABLE trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  trip_number text NOT NULL UNIQUE, route_id uuid NOT NULL REFERENCES routes,
  departure_at timestamptz NOT NULL, arrival_at timestamptz NOT NULL,
  CHECK (arrival_at > departure_at),
  status text NOT NULL DEFAULT 'SCHEDULED'
    CHECK (status IN ('SCHEDULED','ON_ROUTE','AT_HUB','BREAKDOWN','COMPLETED','CANCELLED'))
);
CREATE TABLE trip_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  trip_id uuid NOT NULL UNIQUE REFERENCES trips,
  bus_id uuid NOT NULL REFERENCES buses, conductor_id uuid NOT NULL REFERENCES profiles
);
CREATE INDEX assignments_by_conductor ON trip_assignments(conductor_id);

-- Link each confirmed order to its existing text parcel ID. Pending orders have no parcel yet.
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  parcel_id text UNIQUE REFERENCES public.parcels(id),
  customer_id uuid NOT NULL REFERENCES profiles,
  origin_hub_id uuid NOT NULL REFERENCES hubs, destination_hub_id uuid NOT NULL REFERENCES hubs,
  CHECK (origin_hub_id <> destination_hub_id),
  sender_name text NOT NULL, receiver_name text NOT NULL, receiver_phone text NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor >= 0),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PAID','CANCELLED','REFUNDED')),
  request_id uuid NOT NULL UNIQUE
);
CREATE INDEX orders_by_customer ON orders(customer_id);
CREATE TABLE payment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  order_id uuid NOT NULL REFERENCES orders, provider text NOT NULL, provider_reference text NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor >= 0),
  status text NOT NULL CHECK (status IN ('PENDING','VERIFIED','FAILED','REFUNDED')),
  UNIQUE (provider, provider_reference)
);
CREATE UNIQUE INDEX one_verified_payment ON payment_attempts(order_id) WHERE status = 'VERIFIED';
CREATE TABLE parcel_legs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  parcel_id text NOT NULL REFERENCES public.parcels(id), trip_id uuid NOT NULL REFERENCES trips,
  position integer NOT NULL CHECK (position > 0),
  from_stop_id uuid NOT NULL REFERENCES route_stops, to_stop_id uuid NOT NULL REFERENCES route_stops,
  CHECK (from_stop_id <> to_stop_id), UNIQUE (parcel_id, position), UNIQUE (id, parcel_id)
);
CREATE INDEX manifest_by_trip ON parcel_legs(trip_id);

-- Hub handovers are read-only in the conductor portal. An unload is not a receipt.
-- These are custody operations with actor and retry protection, not the existing
-- public.parcel_events customer timeline. Publish timeline entries via the trusted API.
CREATE TABLE handling_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  parcel_id text NOT NULL REFERENCES public.parcels(id), leg_id uuid,
  FOREIGN KEY (leg_id, parcel_id) REFERENCES parcel_legs(id, parcel_id),
  actor_id uuid NOT NULL REFERENCES profiles,
  action text NOT NULL CHECK (action IN ('PICKUP','INTAKE','LOAD','UNLOAD','RECEIPT','DELIVER')),
  CHECK (action NOT IN ('LOAD','UNLOAD') OR leg_id IS NOT NULL),
  request_id uuid NOT NULL UNIQUE,
  UNIQUE NULLS NOT DISTINCT (parcel_id, leg_id, action)
);
CREATE UNIQUE INDEX one_delivery ON handling_events(parcel_id) WHERE action = 'DELIVER';
CREATE TABLE hub_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid NOT NULL UNIQUE REFERENCES handling_events,
  hub_id uuid NOT NULL, operator_id uuid NOT NULL,
  FOREIGN KEY (hub_id, operator_id) REFERENCES hub_memberships(hub_id, operator_id)
);
CREATE TABLE delivery_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  parcel_id text NOT NULL REFERENCES public.parcels(id), verifier_id uuid NOT NULL REFERENCES profiles,
  method text NOT NULL CHECK (method IN ('OTP','IDENTITY_CHECK')),
  verified_at timestamptz NOT NULL
);
CREATE TABLE exceptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  parcel_id text NOT NULL REFERENCES public.parcels(id), reported_by uuid NOT NULL REFERENCES profiles,
  reason text NOT NULL, resolved_at timestamptz
);
CREATE TABLE commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid NOT NULL UNIQUE REFERENCES handling_events,
  conductor_id uuid NOT NULL REFERENCES profiles, amount_minor bigint NOT NULL CHECK (amount_minor > 0)
);
CREATE TABLE penalties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  exception_id uuid NOT NULL UNIQUE REFERENCES exceptions,
  conductor_id uuid NOT NULL REFERENCES profiles, amount_minor bigint NOT NULL CHECK (amount_minor > 0)
);

-- Operational support and optional location reporting.
CREATE TABLE breakdown_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  trip_id uuid NOT NULL REFERENCES trips, reported_by uuid NOT NULL REFERENCES profiles,
  location text NOT NULL, description text NOT NULL, resolved_at timestamptz
);
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  recipient_id uuid NOT NULL REFERENCES profiles, message text NOT NULL, read_at timestamptz
);
CREATE TABLE trip_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  trip_id uuid NOT NULL REFERENCES trips, recorded_at timestamptz NOT NULL,
  latitude numeric NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude numeric NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  heading_deg numeric CHECK (heading_deg BETWEEN -180 AND 180),
  UNIQUE (trip_id, recorded_at)
);

-- Restrict only tables created here. Never expose a service key to the portals.
DO $security$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'hub_memberships', 'buses', 'routes', 'route_stops', 'trips', 'trip_assignments', 'orders', 'payment_attempts', 'parcel_legs', 'handling_events', 'hub_receipts', 'delivery_verifications', 'exceptions', 'commissions', 'penalties', 'breakdown_reports', 'notifications', 'trip_locations'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
  END LOOP;
END $security$;

GRANT SELECT ON profiles TO authenticated;
CREATE POLICY read_own_profile ON profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));
COMMIT;
