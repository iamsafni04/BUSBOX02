# BusBox (`busbox.lk`) — Sri Lankan Inter-Route B2B Bus Parcel Network

BusBox is a multi-portal B2B parcel delivery platform built on Sri Lanka's inter-city passenger bus network and regional transfer hubs.

## Team Portals & Ownership

| Team Member | Portal | Subdomain | Local Port | Directory |
| :--- | :--- | :--- | :--- | :--- |
| **Ahamed** *(Team Lead)* | Admin Portal | `admin.busbox.lk` | `3001` | `apps/admin` |
| **Zuha (Maryam)** | Customer & Live Tracking | `customer.busbox.lk` | `3002` | `apps/customer` |
| **Amna** | Hub Management | `hub.busbox.lk` | `3003` | `apps/hub` |
| **Hamsa (Hamza)** | Conductor Portal | `conductor.busbox.lk` | `3004` | `apps/conductor` |
| **Atheef** | Bus Management | `bus.busbox.lk` | `3005` | `apps/bus` |

## Shared Packages & Documentation

- **Shared Design System (`@busbox/ui`):** `packages/ui` — Light Red & White theme, official BusBox logo, unified navigation sidebar, top bar, `BackIconButton`, `CustomerCareButton`, 3D directional `LiveBusMarker`, and shared mock demo store.
- **Shared Database Contracts (`@busbox/database`):** `packages/database` — Shared TypeScript domain types, parcel lifecycle statuses, and Phase 2 PostgreSQL/Prisma schema workspace.
- **University Documentation:** `university-documents/` — System architecture, ER/UML diagrams, security design, and module evaluation guides.
- **Team Workflow Guide:** [AGENTS.md](./AGENTS.md)

## Quick Start (Frontend Development)

1. Install dependencies once from the repository root:
   ```bash
   npm install
   ```
2. Run your assigned portal locally:
   ```bash
   npm run dev:admin      # http://localhost:3001
   npm run dev:customer   # http://localhost:3002
   npm run dev:hub        # http://localhost:3003
   npm run dev:conductor  # http://localhost:3004
   npm run dev:bus        # http://localhost:3005
   ```
3. Build or typecheck before committing:
   ```bash
   npm run typecheck
   npm run build:all
   ```
