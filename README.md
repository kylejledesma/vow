# Vow

The single coordination hub for a wedding party: native group chat plus
always-current tabs for announcements, a role-filtered schedule, tasks,
contacts, a venue floor plan and a playlist. See
[`Wedding Party App Claude Code Build Prompt.md`](./Wedding%20Party%20App%20Claude%20Code%20Build%20Prompt.md)
for the full spec and build phases.

## Stack

Next.js (App Router, TypeScript) + Tailwind · Supabase (Postgres, Auth,
Realtime, Storage) · Serwist for the PWA/service worker · Vitest + Playwright
+ pgTAP for tests. See the build prompt for the full rationale.

## Prerequisites

- Node 24+
- Docker (for the local Supabase stack)
- The Supabase CLI (`npx supabase ...` works with no global install)

## Setup

```bash
npm install
cp .env.example .env.local
npx supabase start
```

`supabase start` prints a local `anon key` and `API URL` — put those in
`.env.local` as `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
`NEXT_PUBLIC_SUPABASE_URL`. It also applies every migration in
`supabase/migrations/` and then runs `supabase/seed.sql`, which produces the
sample wedding (Alex & Sam, Sat Jun 12 2027, The Orchard House) used on every
screen in dev.

```bash
npm run dev
```

Open http://localhost:3000 — it redirects to `/home`.

## Everyday commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (service worker disabled, so edits hot-reload) |
| `npm run build` | Production build (also compiles the service worker) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest unit tests |
| `npx playwright test` | End-to-end tests (needs `npm run build` output; see `playwright.config.ts`) |
| `npx supabase db reset` | Re-applies all migrations and the seed from scratch |
| `npx supabase test db` | Runs the pgTAP suite in `supabase/tests/database` |
| `npx supabase gen types typescript --local > lib/supabase/types.ts` | Regenerate typed DB client after a schema change |

## Project layout

```
app/
  (app)/          five-tab shell: home, chat, schedule, tasks, more/*
  sw.ts           service worker source (built by Serwist into public/sw.js)
components/
lib/
  supabase/       browser/server/middleware Supabase clients
  nav.ts          tab-bar active-route logic
supabase/
  migrations/     schema (0001) and RLS policies (0002)
  seed.sql        sample wedding, run after every `db reset`
  tests/database/ pgTAP tests
tests/
  unit/           Vitest
  e2e/            Playwright
```

## Security model

Every table (except `weddings`) carries `wedding_id`, so a multi-wedding
launch needs no schema rewrite — v1 behavior is still single-wedding.
Permissions are enforced with Postgres row-level security keyed on
`auth.uid()`, a member's team memberships, and a member's channel
memberships — never only in the UI. See `supabase/migrations/0002_rls.sql`
for the policies and the helper functions they're built on
(`is_admin_for`, `is_in_team`, `is_in_channel`, etc).

## Environment variables

See `.env.example`. Secrets are never committed; `.env*` is gitignored
except `.env.example`.

## Deploying

App on Vercel, backend on Supabase. Set the same variables from
`.env.example` in the Vercel project settings, and point
`NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` at your hosted
Supabase project instead of the local stack. Run the migrations against that
project with `npx supabase db push`.
