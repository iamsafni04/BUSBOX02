# Conductor handoff from Atheef to Hamza

[Practice roster for all 109 depots](./conductor-handoff-practice.csv)

Each row contains the depot code and name, conductor ID, name, NIC, contact number, and email used by the Bus Management registration form. These are fictional practice records. Treat the NIC and contact number columns as text when opening the CSV in a spreadsheet. The local records already have a practice depot link and can be selected in Bus Management's New Assignment form.

The [Supabase practice catalogue SQL](../sql/19-conductor-practice-reference.sql) stores the same 109 records in a private reference table for SQL Editor review and returns the conductor and depot counts. Shared dispatch uses the provisioned profiles and assignments described below.

## Shared project

1. Atheef registers the real conductor's staff details under the correct depot in Bus Management.
2. Provision the conductor's login through the team's existing staff flow. Confirm that the account has an active `CONDUCTOR` profile, then link that same profile to Atheef's staff record and depot. The existing [depot link SQL](../sql/07-depot-link.sql) takes the operator profile UUID, conductor profile UUID, depot code and name, and staff record UUID.
3. Atheef assigns the conductor and bus to a route and sets the departure and arrival times and destination depot. Share the conductor's name, employee ID, work email, depot code, and assigned trip number with Hamza. Keep real NICs, contact numbers, identity photos, and credentials in the approved staff workflow.
4. Hamza signs in to the Conductor portal with the provisioned account and checks the trip and ordered stops. `GET /api/v1/me/trips?scope=current` matches `trip_assignments.conductor_id` to the signed-in user's profile UUID. The employee ID identifies the staff record in the roster.

The practice CSV contains no shared Supabase account credentials. To verify the shared flow, use a provisioned conductor account and an assignment saved in the same Supabase project used by the Conductor portal.
