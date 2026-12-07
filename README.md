# Party of Honor

A mobile-first PWA that is the single coordination hub for a wedding party: native group chat, a role-filtered schedule, announcements, tasks, contacts, a venue floor plan and a wedding playlist — all enforced server-side so each person sees only their own slice.

## Stack

TypeScript everywhere, npm workspaces (`shared/`, `server/`, `client/`). React 18 + Vite + Tailwind + TanStack Query + Socket.IO on the client; Node 20 + Express 4 + Prisma + PostgreSQL 16 + Socket.IO on the server. See the build prompt (`Wedding Party App Claude Code Build Prompt.md`) for the full spec this implements, and `DECISIONS.md` for every judgment call made while building it.

## Local setup

Prerequisites: Node 20+, Docker (for Postgres).

```powershell
npm install
npm run db:up
Copy-Item .env.example server/.env
npm run db:migrate
npm run db:seed
npm run dev
```

`npm run dev` runs the server (port 3000) and the client (port 5173, proxying `/api` and `/socket.io` to the server) together. Open http://localhost:5173.

With `ENABLE_DEV_LOGIN=true` (the `.env.example` default), visit `/dev/login/alex`, `/maya`, `/theo`, `/rosa` or `/jonah` to start a session as that seeded persona without an invite link, so every role can be tried in seconds. `ENABLE_DEV_LOGIN` is ignored whenever `NODE_ENV=production`.

### Push notifications

Generate your own VAPID keys and put them in `server/.env`:

```powershell
npm run gen:vapid --workspace server
```

On iPhone, push only works once the app has been added to the Home Screen — onboarding's last step prompts for this.

### Optional AI floor-plan redraw

Set `ANTHROPIC_API_KEY` in `server/.env` to enable the "Redraw in app style" button on the Venue screen. Without a key, the button is hidden and the manual pin editor (which always works, no key required) is the only path to lay out the venue.

## Scripts

| Command | Does |
| --- | --- |
| `npm install` | Installs every workspace |
| `npm run db:up` | Starts Postgres via `docker-compose` |
| `npm run db:migrate` | Applies Prisma migrations |
| `npm run db:seed` | Loads the sample wedding (Alex & Sam) |
| `npm run dev` | Server + client with hot reload |
| `npm test` | Vitest (server: policy, permission matrix, invites, recovery, sockets) |
| `npm run e2e` | Playwright against the running app |
| `npm run build` | Builds the client and compiles the server |
| `npm start` | Runs the built server, which also serves the built client |

## Architecture

- **`shared/`** — zod schemas for every request/response shape, the app's config constants (`APP_NAME`, palette presets, role presets) and the WCAG contrast helper used by both the server's theme validation and the client's live preview. This is the only definition of the wire format; client and server both import it.
- **`server/src/policy/`** — the single authorization module. Every route and every socket handler calls a pure function here (`canReadEvent`, `canPostToChannel`, `canSetSongStatus`, ...) before touching data, and list queries filter with the same rules rather than fetching everything and filtering client-side. The UI hides what a user cannot do; the server is what actually refuses it (403/404).
- **`server/src/routes/`** — one Express router per resource, matching the API contract in the build prompt.
- **`server/src/realtime/`** — the Socket.IO server. Sockets authenticate via the same session cookie as HTTP, join `wedding`, `member:<id>` and one `channel:<id>` room per channel, and `access:changed` triggers a rejoin so a permission change takes effect without a reconnect.
- **`server/src/adapters/`** — email, SMS, push and file-storage each sit behind a small interface with a dev adapter (console/local-disk) and a real one (Resend/Twilio/S3/web-push) that only switches on when its keys are set. The whole app runs with zero third-party accounts.
- **`client/src/pages/`** — one file (or folder) per screen in the Screens section of the build prompt, matching the prototype screenshots in `docs/prototype/`.
- **`client/src/theme/`** — applies the wedding's accent/background as CSS variables on `document.documentElement`, caches the last theme in `localStorage` to avoid a flash on load, and repaints on the server's `theme:changed` socket event with no reload.

## Deploying

The server serves the built client and the API from one Express process, so the whole app ships as a single Docker image:

```dockerfile
FROM node:20-bookworm AS build
WORKDIR /app
COPY . .
RUN npm install && npm run build

FROM node:20-bookworm-slim
WORKDIR /app
COPY --from=build /app /app
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "run", "start"]
```

Run it against a managed Postgres (Render, Railway, Fly, RDS, etc.) with `DATABASE_URL` pointing at it, and run `npx prisma migrate deploy --schema server/prisma/schema.prisma` once against that database before first boot.

### Creating a real wedding

1. Set a strong, private `SETUP_TOKEN` in production's environment (not the dev default).
2. `POST /api/setup` once, with that token plus the couple's names, date, venue and the first admin's name/email. This only works while no wedding exists yet — it is refused on every call after the first.
3. That first admin can then create invites for everyone else from the app itself (More → Invite someone).

## Known limitation in this build's sandbox

This repository was built end-to-end in an automated sandbox whose Docker Desktop networking corrupts the Postgres wire protocol between the Windows host and a container (confirmed with both Prisma and a plain `pg` client; connections from *inside* the Docker network work perfectly). Because of that, `db:migrate`, `db:seed`, and the test suites could not be run directly against `localhost:5432` in that sandbox from the Windows host. They were instead run inside a throwaway Linux container on the same Docker network as Postgres, where this bug doesn't apply — and there, everything passed: Prisma's migration and seed, the full Vitest suite (policy, permissions, invites, recovery, sockets — 35/35), a production `npm start` smoke test (static client, API, session login), and the full Playwright e2e suite (7/7). See `DECISIONS.md` for the bugs this process found and fixed along the way. On a normal machine this networking bug is not expected to occur; the commands above should just work directly.
