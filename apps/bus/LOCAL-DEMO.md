# Bus operator practice

From the repository root with the workspace dependencies installed, use Node 22.12+ and Chrome.

    npm install --prefix apps/bus/tests
    npm test --prefix apps/bus/tests
    npm run local --prefix apps/bus/tests

Open http://127.0.0.1:3015/ and use batticaloa@example.test or colombo@example.test with the practice-only password practice. Never enter real credentials. The database is isolated in memory and resets on process restart. Stop the server with Ctrl+C before re-running tests.

1. Sign in as Batticaloa and open Dashboard. Select Conductors, then Sample 3.
2. Choose TEST-001, a route and future times in Sri Lanka. Confirm assignment. Refresh to check it persists while the server runs.
3. Try the same times again to see the conflict. Cancel the future booking from Trip Assignments.
4. Visit Live Monitoring for a stationary sample phone fix. After two minutes the service labels it last known. No real phone data is sent. Visit Breakdown for the sample incident.
5. In Maintenance send TEST-001 to the workshop and release it. Register another bus, edit capacity and add a route with stops.
6. Sign out and choose Colombo. Its fleet and assignments are separate. All names, plates and GPS in this practice database are synthetic.

Port 3005 now defaults to live data even if the old demo URL is bookmarked. The public /network page shows only Supabase counts and the historical NTC schedule. The normal app uses the separate .env.local configuration. Never run tests/fixture.sql in Supabase. See sql/README.md before team review.
