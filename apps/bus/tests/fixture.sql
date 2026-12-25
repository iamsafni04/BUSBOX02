-- Isolated PGlite fixture only. Do not run on Supabase.
CREATE ROLE authenticated;
CREATE ROLE anon;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT current_setting(''test.uid'')::uuid';
GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE TYPE busbox_role AS ENUM ('ADMIN','CONDUCTOR','CUSTOMER','HUB_OPERATOR','BUS_OPERATOR');
CREATE TABLE profiles(id uuid PRIMARY KEY,display_name text,role busbox_role,active boolean DEFAULT true);
CREATE TABLE buses(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),operator_id uuid REFERENCES profiles,
  plate_number text UNIQUE,parcel_capacity int CHECK(parcel_capacity>0),created_at timestamptz DEFAULT now());
CREATE TABLE routes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),operator_id uuid REFERENCES profiles,name text,UNIQUE(operator_id,name));
CREATE TABLE route_stops(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),route_id uuid REFERENCES routes,
  position int,roadside_name text,hub_id uuid,UNIQUE(route_id,position));
CREATE TABLE trips(id uuid PRIMARY KEY,trip_number text UNIQUE,route_id uuid REFERENCES routes,
  departure_at timestamptz,arrival_at timestamptz,status text DEFAULT 'SCHEDULED');
CREATE TABLE trip_assignments(trip_id uuid UNIQUE REFERENCES trips,bus_id uuid REFERENCES buses,conductor_id uuid REFERENCES profiles);
CREATE TABLE trip_locations(trip_id uuid REFERENCES trips,latitude numeric,longitude numeric,recorded_at timestamptz,heading_deg numeric);
CREATE TABLE breakdown_reports(trip_id uuid REFERENCES trips,location text,description text,created_at timestamptz DEFAULT now(),resolved_at timestamptz);
CREATE TABLE parcel_legs(trip_id uuid REFERENCES trips);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE buses ENABLE ROW LEVEL SECURITY;
ALTER TABLE routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE route_stops ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON profiles,buses TO authenticated;
CREATE POLICY read_self ON profiles FOR SELECT USING (id=auth.uid());
CREATE POLICY public_buses ON buses FOR SELECT USING (true);

CREATE TABLE bus_operators(profile_id uuid PRIMARY KEY REFERENCES profiles, approval_status text NOT NULL);
ALTER TABLE bus_operators ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON bus_operators TO authenticated;
CREATE POLICY read_own_company ON bus_operators FOR SELECT USING (profile_id=auth.uid());
