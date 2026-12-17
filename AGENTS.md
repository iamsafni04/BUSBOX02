# BusBox Engineering & Team Coordination Guide (`AGENTS.md`)

This guide defines the mandatory folder boundaries, UI design system standards, code commenting conventions, and Git collaboration workflow for all 5 BusBox portals (`busbox.lk`).

---

## 1. Identity & Scope Check (Mandatory First Step)

Before editing any file:
1. Confirm which team member is working (for example: *"My name is Amna, my part is Hub Management"*).
2. Read that member's status file at the repository root:
   - **Ahamed** (`admin.busbox.lk`): [ahamed-agent.md](./ahamed-agent.md)
   - **Zuha / Maryam** (`customer.busbox.lk`): [zuha-agent.md](./zuha-agent.md)
   - **Amna** (`hub.busbox.lk`): [amna-agent.md](./amna-agent.md)
   - **Hamsa / Hamza** (`conductor.busbox.lk`): [hamsa-agent.md](./hamsa-agent.md)
   - **Atheef** (`bus.busbox.lk`): [atheef-agent.md](./atheef-agent.md)
3. Check the **Ordered Feature & Integration Log** (`#001`, `#002`, ...) in teammates' status files to stay aligned on shared routes, parcel statuses, and data contracts.

---

## 2. Strict Folder Ownership (Zero Merge Conflicts)

Each team member works strictly inside their own portal folder and their own status file:

| Team Member | Portal & Local Port | Allowed Edit Paths |
| :--- | :--- | :--- |
| **Ahamed** *(Team Lead)* | Admin (`:3001`) | `apps/admin/**`, `ahamed-agent.md`, plus shared `packages/**`, `AGENTS.md`, `university-documents/**` |
| **Zuha (Maryam)** | Customer & Live Tracking (`:3002`) | `apps/customer/**`, `zuha-agent.md` |
| **Amna** | Hub Management (`:3003`) | `apps/hub/**`, `amna-agent.md` |
| **Hamsa (Hamza)** | Conductor Portal (`:3004`) | `apps/conductor/**`, `hamsa-agent.md` |
| **Atheef** | Bus Management (`:3005`) | `apps/bus/**`, `atheef-agent.md` |

### Hard Boundary Rules
- **NEVER** modify another member's `apps/<portal>/` folder or another member's `*-agent.md` file.
- **NEVER** edit `packages/ui/` or `packages/database/` directly unless you are **Ahamed** (Team Lead). If a new shared component or data field is needed, add it under **Shared Requests for Lead (Ahamed)** in your own `*-agent.md` file.

---

## 3. Unified UI Design System (`@busbox/ui`)

All 5 portals follow the finalized BusBox Figma Design System (`00 — Design System (Shared)`):
- **Theme:** Strictly **Light Red & White** — never use dark sidebars.
  - Primary Red: `#DC2626` (Hover `#B91C1C`, Soft Red Tint `#FEF2F2`)
  - Canvas Background: `#F8FAFC`
  - Card & Sidebar Surface: `#FFFFFF` with subtle `#E5E7EB` borders
  - Primary Ink: `#111827`, Secondary Ink: `#6B7280`
- **Typography:** `Plus Jakarta Sans` across headings, labels, numbers, and tables.
- **Shared Chrome (Required on Every Portal):**
  - **Light Sidebar:** Official BusBox logo (`nn.png`) + unified clean Lucide icons (`20px`, borderless) matching across portals.
  - **Unified Top Bar:** Mandatory **Notification** icon button + **Complaint** icon button + **3 role-specific quick actions**.
  - **Floating Customer Care Button:** Fixed bottom-right on every page (including Login & Forgot Password pages).
  - **Unified Back Icon:** Use `BackIconButton` from `@busbox/ui` (clean borderless `24×24` `#111827` left arrow) wherever a Back action appears.
  - **Live Tracking Bus Marker:** Use `LiveBusMarker` from `@busbox/ui` (top-down 3D red bus PNG) with heading degrees (`0°` North/Up, `-90°`/`90°` East/West, `180°` South) so the bus turns naturally along roads.

---

## 4. End-to-End Parcel Lifecycle (Shared Across All 5 Portals)

Example route: **Moratuwa → Colombo Hub → Batticaloa Hub → Jaffna**
1. `BOOKED` — Customer creates a booking and receives a Booking Number (`BBX-YYYY-NNNN`).
2. `PICKED_UP_ROADSIDE` — Conductor A accepts the parcel at a roadside stop (e.g., Dehiwala) and transports it to Colombo Hub.
3. `AT_ORIGIN_HUB` — Colombo Hub enters the Booking Number, generates/prints the signed QR label, and assigns connecting Bus B (`Colombo → Batticaloa`).
4. `IN_TRANSIT` — Conductor B scans the QR code into custody and transports the parcel along the live route.
5. `AT_TRANSFER_HUB` — Batticaloa Hub scans arrival, matches connecting Bus C (`Batticaloa → Jaffna`), and dispatches to Conductor C.
6. `READY_FOR_COLLECTION` / `DELIVERED` — Delivered either at a roadside stop (receiver tracks live bus location and verifies 6-digit OTP / Bill QR with conductor) or collected at the nearest hub.

---

## 5. Code Clarity & Clean Standards

1. **Beginner-Friendly Comments:**
   - Start every `.ts` and `.tsx` file with a short plain-English comment explaining its purpose.
   - Add concise comments above components, helper functions, and state logic explaining **what** they do and **why**, so every team member can explain their module clearly during university viva evaluations.
2. **Clean Authorship:**
   - Keep all source files, documentation, UI strings, and commit messages clean, professional, and authored naturally by the BusBox engineering team.
3. **Frontend-First Service Layer:**
   - Keep mock/demo data reads inside each portal's `src/services/` folder (backed by `@busbox/database` types and `@busbox/ui` demo data) so Phase 2 backend API integration only swaps service functions without rewriting UI components.

---

## 6. Git Branch & Pull/Push Workflow

### Branch Structure (`iamsafni04/BUSBOX02`)
- `main` — Stable release branch (updated only via Pull Request from `dev` by Team Lead).
- `dev` — Shared integration branch where all 5 team members open Pull Requests.
- Personal portal branches (branch off `dev`):
  - `feat/ahamed-admin` — Ahamed (`apps/admin`)
  - `feat/zuha-customer` — Zuha / Maryam (`apps/customer`)
  - `feat/amna-hub` — Amna (`apps/hub`)
  - `feat/hamsa-conductor` — Hamsa / Hamza (`apps/conductor`)
  - `feat/atheef-bus` — Atheef (`apps/bus`)

### Daily Team Workflow
1. **Never push directly to `main` or `dev`.** Always work on your own branch and open a Pull Request into `dev`.
2. Sync your branch with latest `dev` before starting new work:
   ```bash
   git checkout feat/<your-branch>
   git pull origin dev
   ```
3. Verify your portal compiles cleanly before committing:
   ```bash
   npm run typecheck -w apps/<your-portal>
   npm run build:<your-portal>
   ```
4. Update your `<name>-agent.md` log (`#001`, `#002`, ...) and stage only your assigned files:
   ```bash
   git add apps/<your-portal> <your-name>-agent.md
   git commit -m "feat(<portal>): concise summary of changes"
   git push origin feat/<your-branch>
   ```
5. Open a Pull Request from `feat/<your-branch>` → `dev` on GitHub.
