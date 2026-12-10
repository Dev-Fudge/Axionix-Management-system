# Axionix Management System

Internal operations app for **Axionix Cargo Surveys & Recoveries**. Staff sign in and run case work from one place: client instructions, cargo incidents, surveys, recoveries, documents, correspondence, tasks, finance, and reports.

Live repository: [Dev-Fudge/Axionix-Management-system](https://github.com/Dev-Fudge/Axionix-Management-system)

## What it does

Typical flow:

1. A **client instruction** is received (organisation, contact, type, assignee, due date).
2. An **incident** records the loss event (type, location, estimated loss).
3. That work can spawn a **survey** (inspection) and/or a **recovery** (amounts demanded and received).
4. **Documents**, **correspondence**, and **tasks** sit on those records.
5. **Finance** tracks invoices, payments, expenses, and client funds on recoveries.

The dashboard shows live counts from tables the signed-in user can access (Supabase row-level security).

| Module | Route | Purpose |
| --- | --- | --- |
| Dashboard | `/dashboard` | Operational overview |
| Instructions | `/instructions` | Client jobs and appointments |
| Incidents | `/incidents` | Loss events |
| Surveys | `/surveys` | Inspection assignments |
| Recoveries | `/recoveries` | Recovery of loss |
| Clients & Contacts | `/clients` | Organisations and people |
| Documents | `/documents` | Files linked to records |
| Correspondence | `/communications` | Mail and other comms |
| Tasks | `/tasks` | Follow-ups |
| Finance | `/finance` | Invoices, payments, expenses, client funds |
| Reports | `/reports` | Operational summary |
| Administration | `/admin` | Current user, roles, and permissions (read-only in the UI) |
| Notifications | `/notifications` | In-app alerts with links into modules |

Unauthenticated users are sent to `/login`.

## Stack

- **Frontend:** React 19, TypeScript, Vite, React Router, Tailwind CSS 4, Lucide icons
- **Backend:** [Supabase](https://supabase.com) (Auth, Postgres, Storage, RLS)
- **Mail parsing:** `postal-mime` for correspondence

There is no separate API server in this repo. The SPA talks to Supabase from the browser using the project URL and publishable key.

## Repository layout

```
frontend/                 Vite + React app
  src/
    pages/                Screens (dashboard, instructions, …)
    services/             Supabase queries and RPCs
    types/                Record shapes
    components/           Layout, tables, notifications
    contexts/             Auth session
    lib/supabaseClient.ts Client bootstrap
  .env.example            Copy to .env.local
```

## Prerequisites

- Node.js 20 or later (includes npm)
- A Supabase project with the Axionix schema, RLS policies, and Auth users
- Employee rows linked through `user_accounts.auth_user_id`

## Setup

```bash
git clone https://github.com/Dev-Fudge/Axionix-Management-system.git
cd Axionix-Management-system/frontend
npm install
copy .env.example .env.local
```

On macOS or Linux, use `cp .env.example .env.local` instead of `copy`.

Edit `.env.local`:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
VITE_SUPABASE_DOCUMENTS_BUCKET=documents
```

Use the **publishable** (anon) key, not the service role key. Never commit `.env.local`.

### Run

```bash
npm run dev
```

Vite listens on all interfaces (`--host 0.0.0.0`). Open the URL it prints (usually `http://localhost:5173`).

### Other scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Typecheck and production build |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |

## Deploy on Vercel (`app.axionixsurveyors.com`)

Keep `www.axionixsurveyors.com` as the public site. Host this staff app on **`app.axionixsurveyors.com`**.

1. In Vercel, import [Dev-Fudge/Axionix-Management-system](https://github.com/Dev-Fudge/Axionix-Management-system).
2. Set **Root Directory** to `frontend`. Framework: Vite. Build: `npm run build`. Output: `dist`.
3. Add environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_DOCUMENTS_BUCKET`.
4. Deploy, then under **Settings → Domains** add `app.axionixsurveyors.com`. If Vercel does not already manage the zone, add the CNAME it shows (usually `cname.vercel-dns.com`).
5. In **Supabase → Authentication → URL configuration**, set Site URL to `https://app.axionixsurveyors.com` and allow redirects for `https://app.axionixsurveyors.com/**`.

`frontend/vercel.json` rewrites unknown paths to `index.html` so React Router URLs work on refresh.

## Auth and data access

- Sign-in is email and password via `supabase.auth.signInWithPassword`.
- Session is kept in `AuthContext` and gates every route except `/login`.
- The signed-in Auth user must map to an active row in `user_accounts` (and usually `employees`) for create flows that stamp `created_by` / `assigned_to`.
- Administration shows the current account, roles (`employee_roles` → `roles`), and permission overrides (`employee_permissions` → `permissions`). It does not edit other users from the UI.
- Notifications use RPCs: `get_my_notifications`, `get_unread_notification_count`, `mark_notification_read`, `mark_all_notifications_read`.

If env vars are missing, the login page explains that Supabase is not configured.

## Supabase objects the app uses

**Tables (selection):** `instructions`, `incidents`, `survey_assignments`, `recovery_assignments`, `organisations`, `contacts`, `documents`, `document_links`, `communications`, `communication_links`, `tasks`, `invoices`, `payments_received`, `expenses`, `client_fund_receipts`, `client_fund_remittances`, `employees`, `user_accounts`, `roles`, `permissions`, `employee_roles`, `employee_permissions`

**Storage:** bucket from `VITE_SUPABASE_DOCUMENTS_BUCKET` (default `documents`)

Schema and policies live in the Supabase project, not in this repository. Counts and lists only include rows RLS allows.

## Security

- `.env`, `.env.local`, and `node_modules/` are gitignored.
- Do not put the Supabase **service role** key in the frontend.
- Production should use the same RLS policies you rely on in development; the UI is not a substitute for database permissions.
