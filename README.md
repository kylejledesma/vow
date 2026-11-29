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
                  (gated: redirects to /login or /onboarding/wedding if not
                  signed in / not yet a member — see (app)/layout.tsx)
  login/          couple & planner email magic-link sign-in
  onboarding/     wedding creation (first-time admin, after sign-in)
  join/[token]/   four-step invite onboarding → anonymous sign-in → /home
  auth/callback/  magic-link redirect target
  api/push/       subscribe + notify routes for Web Push
  sw.ts           service worker source (built by Serwist into public/sw.js)
components/
lib/
  supabase/       browser/server/middleware/admin (service-role) clients
  auth.ts         getCurrentMember() — session + members row, fails closed
  push.ts         server-side VAPID push sending
  push-client.ts  client-side push subscription registration
  nav.ts          tab-bar active-route logic
supabase/
  migrations/     schema (0001), RLS (0002), invite/wedding RPCs (0003),
                  realtime publication (0004)
  seed.sql        sample wedding, run after every `db reset`
  tests/database/ pgTAP tests, including cross-team RLS denial proofs
tests/
  unit/           Vitest
  e2e/            Playwright (public-route smoke tests only in Phase 1;
                  full authenticated flows are Phase 4 scope per the build
                  prompt)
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
except `.env.example`. Generate VAPID keys for Web Push with
`npx web-push generate-vapid-keys` — set the public one as both
`VAPID_PUBLIC_KEY` and `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.

## Phase 1 demo checklist

Invites, roles, and realtime chat. Matches the build prompt's Phase 1 gate.

1. **Couple sign-in + wedding creation** — visit `/login`, enter an email,
   follow the magic link (locally: check Mailpit at
   http://127.0.0.1:54324). A brand-new user lands on
   `/onboarding/wedding`; fill it in and you're the founding admin at `/home`.
2. **Invite someone** — More → Invite someone (admin-only). Pick a role
   preset, adjust chats/schedule, create the invite, copy the link.
3. **Join** — open the link in a private/incognito window (or another
   device). Walk through welcome → quick setup → what you get → stay in the
   loop → Join. You land on `/home` as a new member, signed in anonymously,
   already in the right channels.
4. **Role-scoped access** — as the admin, confirm People lists everyone with
   their real role titles; confirm the new member shows up immediately.
5. **Realtime chat** — open the same channel as both the admin and the new
   member (two windows). Send a message from one; it appears in the other
   within a second with no reload. Send your own message and confirm it's
   right-aligned in the accent color.
6. **Permission refusal, proven** — run `npx supabase test db`. The
   `01_cross_team_rls` suite creates a Bridesmaid and a Groomsman against the
   same wedding and proves, by calling the tables directly (not through the
   UI), that the Groomsman cannot read a Bridesmaids-only channel message or
   announcement, and that only an admin — not even the member who suggested
   it — can change a song's must-play/do-not-play status.
7. **Mute respected** — mute a channel as the new member, have the admin
   send a message there, confirm `/api/push/notify` reports it as
   `sent + failed = 0` (no subscription attempted) for the muted member.

## Deploying

App on Vercel, backend on Supabase. Set the same variables from
`.env.example` in the Vercel project settings, and point
`NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` at your hosted
Supabase project instead of the local stack. Run the migrations against that
project with `npx supabase db push`.
