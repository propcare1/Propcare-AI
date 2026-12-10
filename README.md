# PropCare AI

PropCare AI is a rental property operations and maintenance management platform built by a three-member BSSE team at the Department of Software Engineering, University of Gujrat (Batch SE-B-23 Evening, Session 2023-2027).

## Implemented Scope (Current Build)

- **Authentication (`frontend/src/components/auth/`)**:
  - Landlord Sign In, Create Account, and Password Reset backed by Supabase Auth (`@supabase/supabase-js`).
  - Automatic `public.users` landlord profile provisioning upon sign in.
- **Landlord Operations Dashboard (`frontend/src/components/dashboard/`)**:
  - **Overview**: KPI counters (`Properties`, `Open Tickets`, `Overcharge Alerts`, `Pending Quotes`), live marquee ticker, quote vs. market benchmark bar chart (`Recharts`), and ticket pipeline chart.
  - **Maintenance Tickets**: Search, status filtering, ticket creation, and live status updates (`Open`, `In Progress`, `Resolved`, `Closed`).
  - **Contractor Quotes**: Overcharge flagging (`>20%` variance over benchmark), quote entry check, and `Approve` / `Reject` actions.
  - **Properties**: Managed unit listing and property creation.
  - **Rent Ledger & Room Baselines**: Monthly rent tracking (`PAID`, `PENDING`, `UNPAID`) and `room_baselines` inspection cards showing similarity percentages and damage flags.
  - **Sample Portfolio Loader**: One-click demo seeding for newly created landlord accounts with zero properties.
- **PostgreSQL + pgvector Schema & RLS (`backend/sql/schema.sql`)**:
  - Core tables (`users`, `properties`, `tickets`, `contractor_quotes`, `room_baselines`, `rent_records`), indexes, grants, and Row Level Security policies.

## Project Structure

```text
Final FYP/
├── backend/
│   └── sql/
│       └── schema.sql
└── frontend/
    ├── public/
    └── src/
        ├── components/
        │   ├── auth/
        │   ├── dashboard/
        │   └── ui/
        ├── lib/
        └── services/
```

## Local Setup

1. Install frontend dependencies:

```bash
cd frontend
npm install
```

2. Create `frontend/.env` with your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

3. Run the development server:

```bash
npm run dev
```

4. Lint or build for production:

```bash
npm run lint
npm run build
```

## Team

- **Ayan Habib (`23014198-096`)** - Project Manager & AI Integration Lead
- **Muhammad Hadi (`23814198-003`)** - Backend Architecture & Messaging Lead
- **Muhammad Ali (`23014198-098`)** - Frontend Dashboard & Database Lead
