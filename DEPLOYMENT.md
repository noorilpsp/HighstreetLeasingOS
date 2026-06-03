# LeasingOS — Deployment Checklist

Hand this document to whoever deploys the app to Vercel and wires production Supabase.

---

## Environment Variables (add to Vercel)

Set these for **Production**, **Preview**, and **Development** on Vercel (Project → Settings → Environment Variables). Values come from your Supabase project and local `.env.local` after setup.

| Variable | Description | Where to find it |
|----------|-------------|------------------|
| `DATABASE_URL` | Postgres connection string (pooler, port **6543**, `?pgbouncer=true` if using transaction pooler) | Supabase → Project Settings → Database → Connection string → **URI** (pooler) |
| `DIRECT_URL` | Direct Postgres connection (port **5432**) for migrations and `drizzle-kit push` | Supabase → Database → **Direct connection** URI |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project API URL | Project Settings → API → **Project URL** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (browser + middleware) | Project Settings → API → **anon public** |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server only — document uploads, admin operations) | Project Settings → API → **service_role** (never expose to client) |

**Notes:**

- If the database password contains `@`, `#`, or `!`, URL-encode it in `DATABASE_URL` and `DIRECT_URL`.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is optional; the app uses `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Do not commit `.env.local` to git.

---

## Pre-deployment steps

Run locally (or in CI) before promoting to production:

1. **`npm run build`** — must complete with **0 errors**. The app uses `export const dynamic = 'force-dynamic'` in the root layout so pages are server-rendered and do not exhaust the DB pool during static generation.
2. **`npm run db:push`** — apply Drizzle schema to the **production** database (use production `DIRECT_URL` locally or a one-off migration job).
3. **`npm run db:seed`** — load baseline mall data (zones, units, tenants, leases, opportunities, etc.).
4. **`npm run seed:auth`** — create Supabase Auth users matching seed `users` rows (`noor@leasingos.com`, `sara@leasingos.com`, `ahmed@leasingos.com`; default password in seed script output).
5. **`npm run db:seed-documents`** — optional sample documents (requires Storage bucket `documents` configured in Supabase).
6. **`npm run db:seed-today-events`** — optional calendar events for the current day.
7. **Change all user passwords** after first login in production (seed passwords are for dev only).

---

## Post-deployment checks

Sign in and verify:

| Page | What to confirm |
|------|-----------------|
| `/login` | Email/password auth; redirect to `/dashboard` |
| `/dashboard` | KPIs load; pipeline value shows **total contract value**; **Renewals at Risk** count |
| `/opportunities` | Kanban and list; real pipeline data |
| `/opportunities/starbucks-renewal` | Detail page, documents, stage badge |
| `/units` | Unit list and filters |
| `/leases` | Rent roll list; **Export** CSV has header rows + totals |
| `/reports` | All four reports; CSV exports download |
| `/tenants/nike` | Correct tenant (not wrong slug) |
| `/calendar` | Real tenant names on events |
| `/tasks` | Task list and completion |
| `/audit` | Audit log entries after changes |

---

## Known limitations (V1)

Per product scope — not bugs:

- **No email/Outlook sync**
- **No separate renewal pipeline** (renewals are opportunity type `renewal` in the main pipeline)
- **No approval workflow engine** (approval UI on opportunity detail is informational only)
- **Responsive web only** (no native mobile app)
- **English LTR UI** (Arabic allowed in data fields)
- **No accounting/ERP integration**
- **No unit floor plan viewer**
- **`/forms`** — dev/preview forms only, not production workflow
- **Rent roll / reports** — read-only; no inline editing from report pages

---

## Production operations

- **Storage:** Ensure private bucket `documents` exists (50MB limit, allowed MIME types per Session 9 setup).
- **Auth:** Only invited `@leasingos.com` (or your domain) users should have accounts; disable public sign-up in Supabase if enabled.
- **Connection pooling:** Use Supabase pooler URL for `DATABASE_URL` in serverless; reserve `DIRECT_URL` for migrations and seeds.
- **Rollback:** Redeploy previous Vercel deployment; schema changes are forward-only unless you run manual SQL.

---

## Useful commands

```bash
npm run dev
npm run build
npm run db:push
npm run db:seed
npm run seed:auth
npm run db:seed-documents
npm run db:seed-today-events
npx tsc --noEmit
```
