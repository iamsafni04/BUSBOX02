# Amna — Hub Management Status (`hub.busbox.lk`)

- **Role:** Hub Management Portal Owner
- **Portal Folder:** `apps/hub` (Local port `3003`)
- **Git Branch:** `feat/amna-hub`

## Current Implemented Features
- Full Hub Management frontend (`apps/hub`) wired to `@busbox/ui` and `HubPortalLayout` (clickable sidebar profile card).
- Real Supabase Auth login & password reset (`HubLoginPage`, `ForgotPasswordPage`).
- Live Supabase data integration across all pages (Dashboard KPIs & recent activity, Receive New Parcel + back-camera QR scanner, Received/Sent Parcels + live list counts, Parcel Details, Assigned Route, Parcel Tracking, Buses, Complaints, Notifications).
- Modular service layer (`authService.ts`, `parcelService.ts`, `supportService.ts`, `hubApi.ts`) + `HUB_BACKEND_SETUP.sql` (Hub Operator RLS policies, grants, and atomic RPCs `accept_parcel_at_hub` & `verify_parcel_delivery`).

## Target Figma Screens (`03 — Hub Management`)
1. Hub Login & Forgot Password
2. Hub Operator Dashboard
3. Receive New Parcel (Booking Number lookup + Generate & Print QR Label)
4. Received Parcels (Customer & Conductor lists + Parcel Details)
5. Sent Parcels (Receiver Collection & Conductor Handover + details)
6. Incoming Buses & Incoming Details + Conductor Handover Summary
7. Outgoing Buses, Outgoing Details & Assigned Parcels
8. Parcel Tracking & Assigned Parcel Route
9. Complaints, Report a Complaint, Notifications & Profile Settings

## Shared Requests for Lead (Ahamed)
- None yet.

## Ordered Feature & Integration Log
- `#001` — Starter portal shell initialized by Team Lead; ready for Hub Management frontend implementation.
- `#002` — Completed all Hub Management UI screens, clickable `HubPortalLayout`, and back-camera QR scanner on `ReceiveNewParcelPage`.
- `#003` — Completed Supabase backend integration (`HUB_BACKEND_SETUP.sql` RLS/RPCs, modular `authService`/`parcelService`/`supportService`, and live queries across all Hub pages).
