# Ahamed — Admin Portal Status (`admin.busbox.lk`)

- **Role:** Team Lead & Admin Portal Owner
- **Portal Folder:** `apps/admin` (Local port `3001`)
- **Shared Ownership:** `packages/ui`, `packages/database`, `AGENTS.md`, `university-documents/`
- **Git Branch:** `feat/ahamed-admin`

## Current Implemented Features
- Monorepo workspace setup (`apps/admin..bus`, `packages/ui`, `packages/database`).
- Shared Light Red & White Design System (`@busbox/ui`) matching finalized Figma `00 — Design System (Shared)`.
- Admin Portal starter shell wired to `@busbox/ui` (`PortalLayout`, official logo, top bar, floating Customer Care button, Back icon, directional 3D bus marker).

## Target Figma Screens (`01 — Admin Portal`)
1. `01 — Admin Login` & `02 — Admin Forgot Password`
2. `03 — Admin Home Dashboard` (Live Sri Lanka Map + 5 parcel pipeline KPIs)
3. `04 — Admin Hubs Management` (+ Add Hub)
4. `05 — Admin Customers & Ban`
5. `06 — Admin Users & Roles`
6. `07 — Admin Buses & Routes` (+ Add Bus / Add Route)
7. `08 — Admin Parcels Management`
8. `09 — Admin Accounts & Payments` (Conductor revenue/payouts & COD customer payouts)
9. `10 — Admin Complaints, Accidents & Care`
10. `11 — Admin Pricing & Tariffs`
11. `12 — Admin Live Map (Full)`
12. `13 — Admin Reports & Analytics`
13. `14 — Admin System Settings`

## Ordered Feature & Integration Log
- `#001` — Reset repository cleanly and set up React + Vite + TypeScript + Tailwind monorepo with `@busbox/ui`, `@busbox/database`, team guides, and 5 portal starters matching the finalized BusBox Figma design.
