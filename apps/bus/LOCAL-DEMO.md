# Bus operator practice

From the repository root with the workspace dependencies installed, use Node 22.12+ and Chrome.

    npm install --prefix apps/bus/tests
    npm test --prefix apps/bus/tests
    npm run local --prefix apps/bus/tests

Use npm run dev -w apps/bus from the repository root and open http://localhost:3005/login. The development server defaults to local PostgreSQL on port 3005. It saves data in apps/bus/node_modules/.bus-local-v3, which a dependency reinstall can clear. Use fictional details only. VITE_BUS_LOCAL=off explicitly selects the configured Supabase environment after a restart. Production builds do not include the development API. The optional npm run local command above starts a separate disposable test server.

Go to Conductors, Add New Conductor, then enter name, employee ID, email, NIC and phone. Register from profile opens the full-name form. Photos are preview only. Use Edit to update details and Deactivate to preserve history. Assign trip selects the active conductor. Local identities cannot log in to the separate conductor portal. Never run tests/fixture.sql in Supabase.

Use colombo@example.test (MK, Mattakkuliya), kandy@example.test (KN, Kandy North), batticaloa@example.test (BT) or the lowercase depot code followed by @example.test. The local password is practice. Plates, operator accounts, capacities, staff, incident and GPS are synthetic. There is one generated bus per directory entry plus one incident vehicle at BT.

1. Sign in at Colombo. Open Assignments and select Assign trip. Select 1 Colombo to Kandy, WP 2309, a conductor and future Sri Lanka departure and arrival times. Kandy North is preselected.
2. Confirm assignment, then use Depart when the vehicle leaves. Neither depot can dispatch it in transit.
3. Sign in at Kandy and open Availability. Confirm arrival only after physical arrival. WP 2309 is now available at Kandy and can return on route 1. Colombo can see its home registration but cannot book it.
4. At Batticaloa try EP 2345 for scheduling or maintenance. EP 3456 has a sample incident and a stationary phone fix.

The historical EX-1-1 times never create trips. The Sri Lankan postal file supplied as LK.zip is credited to GeoNames under CC BY 4.0. Its coordinates are approximate. The directory omits personal contact details.

Port 3005 local aliases are in local-depot-logins.csv. Use practice only in the loopback portal. The local admin alias is admin@busbox.lk. Colombo and Kandy shortcuts select MK and KN. No mailboxes or Auth users are provisioned. All approved linked operators can read fleet details. Only the current depot or admin may edit capacity on a bus without an open trip. Admin selects the destination depot on registration. Apply 11-fleet-access.sql in staging after part4-install before switching to a connected build. Existing public read policies are unchanged.
