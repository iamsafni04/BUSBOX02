# Atheef — Bus Management Status (`bus.busbox.lk`)

- **Role:** Bus Management Portal Owner
- **Portal Folder:** `apps/bus` (Local port `3005`)
- **Git Branch:** `Bus-Management-Atheef`

## Current Implemented Features
- Clean Bus Management starter shell wired to `@busbox/ui` (Light Red & White theme, sidebar, unified top bar, floating Customer Care button).

## Target Figma Screens (`05 — Bus Management`)
1. Operator Login, Forgot Password, Verify Recovery Code & Reset Password
2. Bus Operator Dashboard (Live Sri Lanka Fleet Map with 6 directional buses)
3. Bus Management, Register Bus, Bus Details, Available Buses & Update Availability
4. Schedules & Schedule Details
5. Conductors, Register Conductor & Add New Conductor
6. Routes & Stops + Route Details
7. Trip Assignments, Assign Trip, Assignment Conflict & Hub-wise Assignments (Colombo, Batticaloa, Jaffna, Galle)
8. Buses on Duty & Live Monitoring Corridor Map
9. Breakdown, Maintenance Management & Operator Settings

## Shared Requests for Lead (Ahamed)
- None yet.

## Ordered Feature & Integration Log
- `#001` — Starter portal shell initialized by Team Lead; ready for Bus Management frontend implementation.
- `#002` - Added routing, responsive shell and simulated authentication. Typecheck and Vite build passed with portable Rollup.
- `#003` - Added demo dashboard, fleet registration, capacity, schedules, route stops, duty and simulated monitoring. Typecheck and build passed with portable Rollup.
- `#004` - Added roster registration, hub dispatch, trip editing and conflict detection. Vite build passed with portable Rollup.
- `#005` - Implemented incident BR-014, replacement dispatch, workshop and settings. All 30 screen routes checked in Chrome, including mobile overflow checks at 390px. Tested recovery, bus and conductor registration, filtering, edits, conflict, hub dispatch and replacement. Typecheck and build passed with portable Rollup. Demo data resets on refresh. No API or shared package changes.

- #006 – 23 December 2026 – Rebuilt the Bus Management
  frontend using React, TypeScript and Tailwind CSS.
  Implemented the dashboard, navigation, bus registration
  and fleet listing. Added a local Next.js backend,
  PostgreSQL database, Prisma schema, migrations and
  bus registration and listing APIs. Added initial
  Dijkstra route optimization and automatic bus
  assignment algorithms. Frontend typecheck passed.
  Authentication, remaining portal screens and
  verified SLTB route integration are pending.

- #007 – 24 December 2026 – Added Chrome smoke tests for the demo portal.
  All 30 routes passed at 1440px and 390px, including title and horizontal
  overflow checks. Valid and invalid sign-in tests, typecheck and production
  build passed. Run `node apps/bus/tests/portal.cjs` after building with
  Chrome and playwright-core available. Backend integration remains separate.
