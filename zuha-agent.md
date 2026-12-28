# Zuha (Maryam) — Customer & Live Tracking Status (`customer.busbox.lk`)

- **Role:** Customer & Live Tracking Portal Owner
- **Portal Folder:** `apps/customer` (Local port `3002`)
- **Git Branch:** `feat/zuha-customer`

## Current Implemented Features
- Login & Sign-Up flows for Individual and Corporate accounts, Forgot Password, and live webcam capture for NIC and selfie verification.
- Dashboard, 4-Step New Parcel Booking & Payment, Booking Confirmation & Box Label, My Parcels, Shipment History, Saved Stops & Hubs, Complaints, Notifications, Live Bus Tracking, and editable Customer Profile with loyalty points.
- Connected to our shared Supabase project (`Team MoraSpark → BusBox`) for Auth, database queries, private Storage uploads (`kyc-documents`, `parcel-photos`), and Realtime updates on Live Tracking and Notifications.
- Added two customer-only tables (`customer_profiles` and `customer_saved_locations`) plus customer RLS policies and grants without modifying existing team tables.

## Local Setup Note
- Copy `apps/customer/.env.example` to `apps/customer/.env.local` and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key) before running `npm run dev:customer`.

## Shared Requests for Lead (Ahamed)
- Optional: move `@supabase/supabase-js` into `packages/database` later if we want all 5 portals sharing one Supabase client file.

## Ordered Feature & Integration Log
- `#001` — Starter portal shell initialized by Team Lead; ready for Customer & Live Tracking frontend implementation.
- `#002` — Built all Customer Portal UI screens from Figma (`01`–`11` + Live Tracking) and live webcam capture for NIC and selfie.
- `#003` — Connected Customer Portal services (`authService`, `parcelService`, `portalService`) to Supabase with RLS, private Storage buckets (`kyc-documents`, `parcel-photos`), and Realtime updates.
