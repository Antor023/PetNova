# PetNova – Pet Care & Veterinary Hospital Management System

**Tagline:** *A New Era of Pet Healthcare*

PetNova is a full-stack veterinary hospital website and multi-role clinic management platform built for a university UI/UX Design course. It combines a bright, accessible public hospital website, role-based portals for **Pet Owners**, **Veterinarians**, and **Administrators**, database-enforced double-booking prevention, and a passwordless **Demo Mode** sandbox for instant instructor evaluation.

---

## Key Features

- **Public Veterinary Website:** Home, About Us, Services (8 catalog items with "Learn More" modal & preselected booking), Veterinarians Directory, Contact Us (persisting to `contact_messages` with honeypot anti-spam), and Explore Demo.
- **Role-Based Portals & Security:**
  - **Pet Owner:** Manage pets (with JPG/PNG/WebP photo upload), book/reschedule/cancel appointments against live open vet slots, inspect read-only medical records & vaccination due dates, manage notifications & profile.
  - **Veterinarian:** Day/Week/Month clinical calendar, confirm/complete/cancel assigned appointments, view charts strictly for assigned patients, author diagnoses, prescriptions, and vaccinations, and configure weekly availability & days off.
  - **Administrator:** Live Recharts analytics computed from underlying rows, recent activity feed, and full CRUD tables (search, filter, sort, pagination) across Users, Pets, Veterinarians, Appointments, Services, Medical Records, Contact Messages, and Hospital Settings.
- **Public Demo Mode:** Click **Explore Demo** to launch any of the three roles in one click (`POST /api/demo-login`) with server-side authentication, strict `is_demo` data isolation, a persistent Demo Mode banner with role switcher, 24-hour auto-reset, and manual **Reset Demo Data**.

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, React Router, Tailwind CSS v4, Lucide React, Recharts, React Hook Form + Zod
- **Backend (Included Full-Stack Runtime):** Express (`server.ts`) + Node.js native SQLite (`node:sqlite` in `petnova.db`) with `scrypt` password hashing, `HttpOnly` session cookies (`Remember Me` sets 30-day persistence vs session cookie), and local `/uploads` storage confinement.
- **Optional Supabase + Vercel Deployment Artifacts:** Complete PostgreSQL migrations (`/supabase/migrations/*`), RLS & Storage policies, and Deno Edge Functions (`/supabase/functions/*`), plus `vercel.json` SPA rewrites.

---

## 1. Local Installation & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables (optional for local preview):**
   Copy `.env.example` to `.env` and customize `ADMIN_EMAIL` / `ADMIN_INITIAL_PASSWORD` if desired.
   *(If omitted, the app renders a one-time `/admin-setup` page linked from `/login` so you can claim the initial production administrator account safely through the UI, which locks immediately afterward.)*
3. **Run in development mode:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.
4. **Type-check & build for production:**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## 2. Optional Supabase + Vercel Production Setup

If deploying to **Vercel** (frontend) + **Supabase** (PostgreSQL, Auth, Storage, Edge Functions):

1. Create a free Supabase project and copy your **Project URL** and **Anon Key** into `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Never expose `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*` variables.
2. Run the SQL migrations in order via the Supabase SQL Editor or CLI:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_rls_and_storage.sql`
   - `supabase/migrations/003_functions_and_seed.sql`
3. **Initial Administrator Setup:** Create your admin user in Supabase Auth (auto-confirmed) or via a local script using `SUPABASE_SERVICE_ROLE_KEY`, then update `profiles.role = 'admin'` in SQL.
4. **Deploy Edge Functions & Set Secrets:**
   ```bash
   supabase functions deploy demo-login
   supabase functions deploy admin-create-user
   supabase functions deploy demo-reset
   supabase secrets set DEMO_OWNER_PASSWORD=... DEMO_VET_PASSWORD=... DEMO_ADMIN_PASSWORD=...
   ```
5. **Auth Redirect URLs & Email/SMTP:**
   - In Supabase Dashboard → Authentication → URL Configuration, add `http://localhost:3000/**` and your Vercel production URL `https://your-app.vercel.app/**`.
   - Note that Supabase’s built-in email service has strict free-tier rate limits; configure custom SMTP (e.g., Resend or Brevo free tier) for reliable signup/reset delivery.
   - Ensure **Demo Mode** accounts (`@demo.petnova.invalid`) are pre-confirmed in Auth and blocked from password reset.
6. **Deploy Frontend to Vercel:**
   `vercel.json` is preconfigured with SPA rewrites so deep links (`/services`, `/demo`, `/dashboard/owner`, etc.) work after page refresh.
7. **Supabase Free-Tier Pause Note:**
   Free Supabase projects pause after ~7 days of inactivity. Before instructor evaluation, verify the project is awake in the Supabase Dashboard (or add a lightweight scheduled GitHub Action pinging `/rest/v1/services?select=id&limit=1` every 5 days).

---

## 3. UI/UX Course Documentation (`/docs`)

- `docs/01_personas.md` — Pet Owner, Veterinarian, and Administrator personas
- `docs/02_user_flows.md` — Mermaid flowcharts for booking, clinical consultation, admin management, and demo entry
- `docs/03_sitemap.md` — Full information architecture
- `docs/04_design_rationale.md` — Color contrast, typography, and spatial rationale
- `docs/05_usability_accessibility.md` — Nielsen's 10 heuristics & WCAG 2.1 AA mapping
- `docs/06_qa_checklist.md` — Pre-submission QA verification report
