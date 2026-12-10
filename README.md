# PropCare AI

PropCare AI is a rental property operations and maintenance management project built by a three-member BSSE team at the Department of Software Engineering, University of Gujrat (Batch SE-B-23 Evening, Session 2023-2027).

## Implemented Scope (Current Build)

This repository contains the working Landlord Web Console and the PostgreSQL database setup:

- **Supabase Authentication (`frontend/src/components/LoginPage.jsx`)**:
  - Landlord Sign In, Create Account, and Password Reset views using Supabase Auth (`@supabase/supabase-js`).
  - Automatic `public.users` landlord profile provisioning upon sign in.
- **Landlord Operations Dashboard (`frontend/src/App.jsx`)**:
  - **Overview**: KPI counters (`Properties`, `Open Tickets`, `Overcharge Alerts`, `Pending Quotes`), live marquee ticker, quote vs. market benchmark bar chart (`Recharts`), and ticket pipeline chart.
  - **Maintenance Tickets (`TicketFeed.jsx`)**: Search, status filtering (`All`, `Open`, `In Progress`, `Resolved`), ticket creation, and live status updates (`Open`, `In Progress`, `Resolved`, `Closed`).
  - **Contractor Quotes (`QuotePanel.jsx`)**: Overcharge detection (`>20%` variance over benchmark), one-click `Approve` / `Reject` actions, and quote checking form.
  - **Properties (`PropertiesView.jsx`)**: Managed unit listing and Add Property workflow.
  - **Rent Ledger & Room Baselines (`LedgerBaselinesView.jsx`)**: Monthly rent status tracking (`PAID`, `PENDING`, `UNPAID`) and `room_baselines` inspection cards showing similarity percentages and damage flags.
  - **Sample Portfolio Loader**: One-click demo seeding for newly created landlord accounts with zero properties.
- **PostgreSQL + pgvector Schema & RLS (`backend/sql/schema.sql`, `backend/sql/rls_policies.sql`)**:
  - Tables: `users`, `properties`, `tickets`, `contractor_quotes`, `room_baselines` (`VECTOR(512)`), and `rent_records`.
  - Row Level Security policies restricting all reads and writes to authenticated landlords for their own units and records.

## Tech Stack (Implemented)

- React 19, Vite 8, Tailwind CSS v4
- `@supabase/supabase-js` (Supabase Auth & PostgreSQL Data API)
- Recharts, Lucide Icons, Motion (`motion/react`), shadcn-style UI & Magic UI components

## Local Setup

1. Install frontend dependencies:

```bash
cd frontend
npm install
```

2. Create `frontend/.env` using `frontend/.env.example`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

3. Run the development server:

```bash
npm run dev
```

4. Build or lint:

```bash
npm run lint
npm run build
```

> **Note:** On hosted Supabase projects where email confirmation is enabled, confirm your registration email before signing in, or disable "Confirm email" under Supabase Dashboard -> Authentication -> Providers -> Email for local testing.

## Team

- **Ayan Habib (`23014198-096`)** - Project Manager & AI Integration Lead
- **Muhammad Hadi (`23814198-003`)** - Backend Architecture & Messaging Lead
- **Muhammad Ali (`23014198-098`)** - Frontend Dashboard & Database Lead
