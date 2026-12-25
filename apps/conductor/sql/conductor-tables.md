# BusBox database tables — Hamsa, Conductor Portal

Hamsa's [existing-project SQL](./existing-project-additions.sql) defines **19 new tables** in the shared `public` schema. The four tables listed separately below already existed. Together they account for the expected 23 tables.

This inventory records the script's contribution, not who ran it in Supabase. The reported count of 23 alone does not verify the live table names.

## Tables added by the conductor script

Listed in creation order. These tables support multiple portals; they are not exclusive to conductors.

| # | Table | Purpose |
|---|---|---|
| 1 | `profiles` | Links a Supabase Auth user to a display name, role and active status. |
| 2 | `hub_memberships` | Links hub operators to their hubs. |
| 3 | `buses` | Stores bus details and parcel capacity. |
| 4 | `routes` | Defines the routes buses follow. |
| 5 | `route_stops` | Lists stops in travel order for each route. |
| 6 | `trips` | Schedules a bus journey on a route. |
| 7 | `trip_assignments` | Links conductors to trips. |
| 8 | `orders` | Links a confirmed booking order to its parcel. |
| 9 | `payment_attempts` | Records payment attempts for an order. |
| 10 | `parcel_legs` | Tracks each segment of a parcel's journey. |
| 11 | `handling_events` | Records custody actions such as pickup and unloading, including who performed them. |
| 12 | `hub_receipts` | Records hub acceptance separately from conductor unloading. |
| 13 | `delivery_verifications` | Tracks verification for final delivery. |
| 14 | `exceptions` | Records problems that interrupt normal parcel handling. |
| 15 | `commissions` | Records conductor earnings. |
| 16 | `penalties` | Records deductions from earnings. |
| 17 | `breakdown_reports` | Records bus breakdowns during trips. |
| 18 | `notifications` | Stores alerts for users. |
| 19 | `trip_locations` | Records location updates for a trip. |

## Existing team tables — not created by this script

- `hubs` — Hub codes and names.
- `parcels` — Parcel records, booking numbers, senders, receivers and statuses.
- `parcel_events` — Customer-facing parcel journey history.
- `complaints` — Complaints linked to parcels.
