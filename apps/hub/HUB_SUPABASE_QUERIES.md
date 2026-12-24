# BusBox Hub Management — Complete Supabase SQL & Query Reference

Run the SQL sections in **Supabase Dashboard → SQL Editor → New query**.

---

## 1. Core Hub Tables

```sql
-- Hubs
create table if not exists hubs (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  created_at timestamptz default now()
);

-- Parcels
create table if not exists parcels (
  id text primary key,
  booking_number text unique,
  sender_name text not null,
  receiver_name text not null,
  origin_hub text not null,
  destination_hub text not null,
  bus_number text,
  handover_status text not null,
  parcel_status text not null,
  source text not null default 'customer', -- 'customer' | 'conductor' | 'receiver'
  list_type text not null default 'hub',   -- 'hub' | 'conductor'
  created_at timestamptz default now()
);

-- Parcel Journey Events
create table if not exists parcel_events (
  id uuid primary key default gen_random_uuid(),
  parcel_id text references parcels(id) on delete cascade,
  title text not null,
  hub_code text,
  status text not null,
  created_at timestamptz default now()
);

-- Complaints
create table if not exists complaints (
  id text primary key,
  parcel_id text references parcels(id),
  complaint_type text not null,
  stop_or_hub text not null,
  description text not null,
  status text not null default 'Submitted',
  created_at timestamptz default now()
);
```

---

## 2. Row Level Security (Testing Policies)

```sql
alter table parcels enable row level security;
create policy "Allow read parcels for testing"
on parcels for select using (true);

create policy "Allow update parcels for testing"
on parcels for update using (true);

alter table parcel_events enable row level security;
create policy "Allow read parcel_events for testing"
on parcel_events for select using (true);

alter table complaints enable row level security;
create policy "Allow read complaints for testing"
on complaints for select using (true);

create policy "Allow insert complaints for testing"
on complaints for insert with check (true);
```

---

## 3. Sample Seed Data

```sql
insert into parcels (id, booking_number, sender_name, receiver_name, origin_hub, destination_hub, bus_number, handover_status, parcel_status, source, list_type)
values
  ('BBX-90421', 'BB-2026-0501', 'Kasun Perera', 'Amal Fernando', 'CMB-01', 'KDY-01', 'CP-3310', 'Drop-off Verified', 'Ready', 'customer', 'hub'),
  ('BBX-90419', null, 'Imal Kumara', 'Ruwani Tennakoon', 'Kurunegala', 'Matara', 'NB-4412', 'Confirmed', 'Pending Check', 'conductor', 'hub'),
  ('BBX-90417', null, 'Dilan Rathnayake', 'Sachi Madushani', 'Kandy', 'Negombo', 'NB-3826', 'Confirmed', 'Ready', 'conductor', 'hub'),
  ('BBX-90431', null, 'Tharindu Bandara', 'Dilani Perera', 'Jaffna', 'CMB-01', 'WP-7731', 'In Transit (Conductor)', 'In Transit (Conductor)', 'conductor', 'conductor')
on conflict (id) do nothing;

insert into parcel_events (parcel_id, title, hub_code, status)
values
  ('BBX-90421', 'Accepted at Colombo Central Hub', 'CMB-01', 'Completed'),
  ('BBX-90421', 'Submitted by customer', 'CMB-01', 'Completed'),
  ('BBX-90419', 'Conductor handover confirmed (NB-4412)', 'CMB-01', 'Completed');

insert into complaints (id, parcel_id, complaint_type, stop_or_hub, description, status)
values
  ('CP-2026-0042', 'BBX-90421', 'Parcel damaged', 'CMB-01', 'Outer carton slightly dented on arrival.', 'In review'),
  ('CP-2026-0038', 'BBX-90419', 'Dispatch issue', 'CMB-01', 'Awaiting bus bay assignment.', 'Submitted')
on conflict (id) do nothing;
```

---

## 4. Production Hub Operator RLS Policies & Grants

```sql
-- Hub Operator: read own hub membership
drop policy if exists "hub_read_own_membership" on public.hub_memberships;
create policy "hub_read_own_membership" on public.hub_memberships
  for select to authenticated
  using (operator_id = (select auth.uid()));

-- Hub Operator: read/update parcels (never confirm conductor scans)
drop policy if exists "hub_read_parcels" on public.parcels;
create policy "hub_read_parcels" on public.parcels
  for select to authenticated
  using (true);

drop policy if exists "hub_update_parcels" on public.parcels;
create policy "hub_update_parcels" on public.parcels
  for update to authenticated
  using (true);

-- Hub Operator: insert custody events (INTAKE, RECEIPT, DELIVER only)
drop policy if exists "hub_insert_handling_events" on public.handling_events;
create policy "hub_insert_handling_events" on public.handling_events
  for insert to authenticated
  with check (actor_id = (select auth.uid()) and action in ('INTAKE', 'RECEIPT', 'DELIVER'));

-- Hub Operator: complaints & notifications
drop policy if exists "hub_read_complaints" on public.complaints;
create policy "hub_read_complaints" on public.complaints
  for select to authenticated using (true);

drop policy if exists "hub_insert_complaints" on public.complaints;
create policy "hub_insert_complaints" on public.complaints
  for insert to authenticated with check (true);

drop policy if exists "hub_read_notifications" on public.notifications;
create policy "hub_read_notifications" on public.notifications
  for select to authenticated
  using (recipient_id = (select auth.uid()));

-- Table-level Grants for Supabase Data API
grant usage on schema public to anon, authenticated;
grant select, update on public.parcels to authenticated;
grant select, insert on public.parcel_events to authenticated;
grant select, insert on public.handling_events to authenticated;
grant select, insert on public.hub_receipts to authenticated;
grant select, insert on public.delivery_verifications to authenticated;
grant select, insert on public.complaints to authenticated;
grant select, insert on public.exceptions to authenticated;
grant select, update on public.notifications to authenticated;
grant select on public.hubs, public.hub_memberships, public.trips, public.trip_assignments, public.buses to authenticated;
```

---

## 5. Cleanup / Reset (Test Project Only)

```sql
truncate table parcel_events, complaints, parcels cascade;
```

---

## 6. Page-by-Page Supabase Queries (Frontend Reference)

1. **HubLoginPage & ForgotPasswordPage**:
   - Sign in: `supabase.auth.signInWithPassword({ email, password })`
   - Reset password: `supabase.auth.resetPasswordForEmail(email)`
2. **DashboardPage (`Find Parcel`)**:
   - `supabase.from("parcels").select("*").ilike("id", parcelId).maybeSingle()`
3. **ReceiveNewParcelPage (`Accept Parcel`)**:
   - Lookup booking: `supabase.from("parcels").select("*").eq("booking_number", bookingNo).maybeSingle()`
   - Accept & generate QR: `supabase.from("parcels").update({ parcel_status: "AT_ORIGIN_HUB", handover_status: "Drop-off Verified" }).eq("id", parcelId)`
4. **ReceivedParcelsPage (`Customer Drop-offs` / `Conductor Handovers`)**:
   - `supabase.from("parcels").select("*").eq("source", source).eq("list_type", list).order("created_at", { ascending: false })`
5. **SentParcelsPage (`Receiver Collection` / `Bus Dispatches`)**:
   - `supabase.from("parcels").select("*").eq("source", mode === "receiver" ? "receiver" : "conductor").eq("list_type", list).order("created_at", { ascending: false })`
6. **ParcelDetailsPage, ParcelTrackingPage & AssignedParcelRoutePage**:
   - Parcel: `supabase.from("parcels").select("*").ilike("id", parcelId).maybeSingle()`
   - Events: `supabase.from("parcel_events").select("*").eq("parcel_id", parcelId).order("created_at", { ascending: false })`
7. **ReceiverCollectionPage (`Verify OTP`)**:
   - Record verification in `delivery_verifications` and update `parcels` status to `DELIVERED` / `Collected`.
8. **BusesPage, IncomingBusDetailsPage & OutgoingBusDetailsPage**:
   - `supabase.from("trips").select("*, trip_assignments(buses(plate_number), profiles(display_name))").order("departure_at", { ascending: true })`
9. **ComplaintsPage & ReportComplaintPage**:
   - List: `supabase.from("complaints").select("*").order("created_at", { ascending: false })`
   - Submit: `supabase.from("complaints").insert({ id, parcel_id, complaint_type, stop_or_hub, description, status: "Submitted" })`
10. **NotificationsPage**:
    - `supabase.from("notifications").select("*").order("created_at", { ascending: false })`
11. **ProfilePage & SettingsPage**:
    - `supabase.from("profiles").select("*").eq("id", userId).single()`
    - `supabase.from("profiles").update({ display_name }).eq("id", userId)`
