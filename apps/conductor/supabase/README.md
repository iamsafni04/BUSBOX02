# Conductor database foundation

This local Supabase project contains the first BusBox migration draft. It models staff-provisioned conductor profiles, buses, routes, trips, per-trip stop schedules, and conductor assignments. Row Level Security lets authenticated users read only their assigned trip data. Browser roles cannot create or change these records.

## Run locally

From the repository root, with Docker and the Supabase CLI installed:

```powershell
supabase --workdir apps/conductor start
```

The first startup applies the migration and seeds two conductors with distinct trips. The local API uses port `55321` and Studio uses `55323`. The seed also creates one unassigned Auth user for the access checks. These are SQL test identities without sign-in credentials. Sign-in provisioning and frontend integration belong to the next milestone.

To verify the seeded data and policies with PostgreSQL's `psql`:

```powershell
psql -h 127.0.0.1 -p 55322 -U postgres -d postgres -v ON_ERROR_STOP=1 -f apps/conductor/supabase/checks/trip_access.sql
```

Use the local database credentials reported by `supabase --workdir apps/conductor status`. The script checks both conductor assignments, an unassigned authenticated user, anonymous reads, and a denied trip mutation. It rolls back its test transaction.

## Shared contract for team review

The existing shared parcel statuses stay the basis for the eventual parcel migration. Use a stable parcel ID for joins and a unique booking number for operator lookup. Have the team lead agree which portal owns trip assignment, which hub action confirms custody, and how the existing QR references resolve to that parcel ID. A receiving hub confirmation would move a parcel to `AT_TRANSFER_HUB`. A completed receiver handover would move it to `DELIVERED`. Keep the shared parcel and custody tables in one team-owned migration after that review.

This local migration is a starting point for the shared Supabase schema. Review table and column names with the team lead before applying it to a hosted project.

## Verify SQL without Docker (Windows)

From the repository root with PostgreSQL 18 tools on PATH, run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File apps/conductor/supabase/checks/verify-local.ps1
```

The script creates a temporary loopback-only cluster, applies the migration and seed, runs the trip access checks, then stops and removes the cluster. It substitutes a minimal Auth schema and simulated user IDs. This verifies PostgreSQL policies, not Supabase login, JWT validation or API access.
