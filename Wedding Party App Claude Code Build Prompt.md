# Wedding Party App: Claude Code Build Prompt

Nov 28, 2026 · @Kyle

> **How to use:** paste everything below this line into Claude Code as the first message of an empty repository. Put screenshots of the clickable prototype in `/docs/prototype/` first, and rename them exactly as listed under Prototype screens. This is a one-shot build: Claude Code runs start to finish without stopping to ask questions.

## Mission

Build a mobile-first PWA that is the single coordination hub for a wedding party. It replaces the scattered group texts, Messenger threads and WhatsApp groups with one app that has native group chat, plus separate, always-current tabs for announcements, a role-filtered schedule, tasks, contacts, a venue floor plan and a wedding playlist.

It is a **role-aware command center**: every person sees only the chats, schedule events, announcements and tasks that apply to them, and the couple and planner control who gets what.

## Principles you must follow

1. **Chat is for chatting; facts live elsewhere.** Announcements, schedule, people, venue and music are structured and pinned, never buried in a chat scroll.
2. **Joining is one tap.** An invite link signs a person in with no password and no app-store download, and lands them in the right chats and schedule.
3. **Everyone sees only their own slice.** Access is enforced on the server by one central authorization module, not only in the UI, and proven by tests.
4. **Calm notifications.** Push only for things that affect the recipient. Every push type can be muted.
5. **Built for one wedding now, many later.** Single-wedding behavior in v1, but every table carries `wedding_id` so multi-tenant launch needs no rewrite.
6. **One run, in order.** Build the whole app in a single run, in the dependency order given under Build plan. Do not stop to ask for approval. Decide, record the decision, keep going, and finish with every test passing.

## Tech stack

Use exactly this stack. The owner works in React and Express, so keep the code conventional and easy for them to read and extend: no meta-frameworks, no clever abstractions, no backend-as-a-service.

| Layer | Choice | Why |
| --- | --- | --- |
| Language | TypeScript (strict) everywhere | One language and shared types across client and server |
| Repo | npm workspaces: `client/`, `server/`, `shared/` | One install, one set of scripts, shared zod schemas |
| Client | React 18, Vite, React Router, TanStack Query, socket.io-client | Plain React single-page app |
| Styling | Tailwind CSS with design tokens as CSS variables | The accent color must be swappable per wedding at runtime |
| PWA | vite-plugin-pwa (Workbox), web app manifest | Install to Home Screen, offline read of schedule and contacts |
| Server | Node 20, Express 4, zod validation, helmet, pino, cookie-parser | Plain Express with routers per resource |
| Database | PostgreSQL 16 with Prisma | Typed queries and migrations |
| Realtime | Socket.IO on the same Express server | Chat delivery, unread counts, live theme and schedule updates |
| Auth | Server-side sessions in an httpOnly cookie, one per device, created by an invite or a recovery code | One-tap join with no password, and recoverable on a new phone |
| Push | `web-push` with VAPID keys | On iPhone it only works after the app is added to the Home Screen, so onboarding must prompt for that |
| Email and SMS | Provider interfaces with dev adapters; Resend and Twilio adapters | Recovery codes only. Runs with no third-party accounts |
| File storage | Storage interface; local-disk adapter by default, S3-compatible adapter via env | Floor plan uploads |
| Floor plans | `pdfjs-dist` renders PDFs in the browser; optional AI redraw calls the Anthropic API from the server | Feature-flagged, off without a key |
| Tests | Vitest, Supertest, Playwright | Unit, API permission matrix, end-to-end flows |
| Local dev | `docker-compose` for Postgres, `npm run dev` for everything | One command to run |
| Deploy | One Docker image: Express serves the API, sockets and the built client | Runs on Render, Railway or Fly with a managed Postgres |

Keep secrets in environment variables, never in the repo. Provide `.env.example` listing every variable with a safe default. The app must run end to end on a laptop with no third-party accounts: every external service sits behind an interface with a dev adapter.

## Roles, invites and permissions

There are no hard-coded roles. Each member has a **role title** (free text such as Maid of Honor, Emcee, Setup Crew, Vendor), membership in **teams** and **channels**, and two permission flags. Roles in the prototype are only presets for the invite form.

**Permission flags**

- `is_admin` (couple, planner, co-admin): edit schedule, post announcements, create invites and channels, assign tasks, edit the floor plan, manage everyone's access.
- `is_music_master`: may mark songs must-play or do-not-play. Admins can always do this.

**What every member can do:** read people and contacts, chat in channels they belong to, read events tagged to their teams or marked for everyone, read announcements aimed at their teams, tick their own tasks, suggest songs, view the venue.

**Teams** are named groups used for targeting: Bridesmaids, Groomsmen, Catering & setup, plus any the couple adds. A team can be the audience of an announcement or the tag on an event. **Channels** are chat rooms with their own membership (for example Shower planning has no matching schedule team).

**Invite flow (admin side).** An admin creates an invite with: invitee name, role title, channels to join, teams (which drive schedule and announcements), music-master switch, co-admin switch. Presets fill these in: Maid of Honor, Best man, Bridesmaid, Groomsman, Family helper, Vendor, Planner. The invite produces a one-time link like `/join/<token>`. Invites expire after 30 days and can be revoked. The admin sees a Recent invites list with Pending and Joined status.

**Invite flow (member side).** Four steps: welcome (couple, date, venue, role), quick setup (name, optional mobile number), what you get (channel list, number of schedule events, tasks), and stay in the loop (notifications switch, Add to Home Screen instructions). Finishing creates the member, attaches the preset channels and teams, and opens the app at Home. The person never picks channels or teams.

**Security rules.** Put every authorization decision in one server module, `server/src/policy/`, made of pure functions such as `canReadEvent(member, event)`, `canPostToChannel(member, channel)` and `canSetSongStatus(member)`. Every route and every socket handler calls it before touching data, and list queries filter with the same rules; never fetch everything and filter in the client. The UI hides what a user cannot do, but the server must refuse it with 403 or 404. Write tests that prove, over both HTTP and the socket, that a Groomsman cannot read a Bridesmaids-only announcement or channel message, and that only admins and music masters can change a song's status.

## Data model

Postgres via Prisma migrations. Every table has `id uuid`, `wedding_id`, `created_at`. Treat this as the starting design, and tell me if you find a better one.

| Table | Key columns | Notes |
| --- | --- | --- |
| `weddings` | name, couple\_names, date, venue\_name, timezone, theme (accent, background, palette key) | One row in v1 |
| `members` | email, display\_name, phone, role\_title, is\_admin, is\_music\_master, notif\_prefs | One per person, has one or more device sessions |
| `teams` | name | Bridesmaids, Groomsmen, Catering & setup, custom |
| `team_members` | team\_id, member\_id |  |
| `channels` | name, kind (all, team, custom) | Everyone channel is created automatically |
| `channel_members` | channel\_id, member\_id, muted, last\_read\_at | Drives unread counts |
| `messages` | channel\_id, member\_id, body, created\_at | Realtime. Text only in v1 |
| `announcements` | title, body, author\_id, pinned, notify | Audience via `announcement_teams` |
| `announcement_teams` | announcement\_id, team\_id | All teams selected means everyone |
| `events` | day, start\_time, title, place, lead\_name, lead\_member\_id, visible\_to\_all | Master schedule. Audience via `event_teams` |
| `event_teams` | event\_id, team\_id | Also allow `event_members` for one-off individual tags |
| `tasks` | title, due\_date, assignee\_id, done, done\_at, created\_by | Assignee sees it in Tasks |
| `songs` | title, artist, suggested\_by, status (request, must, dnp) | Status writable by admin or music master only |
| `venues` | name, source\_file\_path, rendered\_image\_path, vector\_svg | Original and styled versions kept |
| `venue_pins` | venue\_id, number, x, y, name, note, lead\_member\_id | x and y as percentages of the plan |
| `invites` | token\_hash, role\_title, preset (channels, teams, flags), expires\_at, accepted\_member\_id, revoked\_at | Store only a hash of the token |
| `push_subscriptions` | member\_id, endpoint, keys, user\_agent | One per device |

Create indexes on `(channel_id, created_at)` for messages and on foreign keys used in policies. Seed a sample wedding (the one in the prototype: Alex and Sam, Sat Jun 12 2027, The Orchard House) with the same people, channels, events, tasks and songs so every screen can be demoed.

Also create `sessions` (member\_id, token\_hash, device label, last\_seen\_at, expires\_at), `recovery_codes` (member\_id, channel, code\_hash, expires\_at, used\_at, attempts) and `audit_log` (actor, action, target, at). Never store raw session tokens, invite tokens or recovery codes; store hashes.

## Screens and behavior

The clickable prototype is the source of truth for layout, copy tone and interaction. Match it. Bottom tab bar, five tabs: **Home, Chat, Schedule, Tasks, More**. More holds **People, Venue, Music, Settings** and, for admins, **Invite someone**. Sub-screens have a back button.

**Home.** Greeting, couple names in the display serif, date, venue and a days-to-go chip. Pinned announcements (newest first, each showing author, time and audience). An "Up next for you" card showing the member's next scheduled event. Admins see a **+ Post** button.

**Post announcement (admin).** Title, message, **multi-select** audience chips (Everyone, Bridesmaids, Groomsmen, Catering & setup, plus any custom team; Everyone selects all and lights up when all are picked), switches for Pin to Home and Send push notification, and a line showing how many people it reaches. Posting is blocked until there is a title and at least one audience. After posting, return to Home with a confirmation toast.

**Chat.** A list of the channels the member belongs to (name, last message preview, member count, unread dot). A thread view with message bubbles (own messages right-aligned in the accent color), sender names, a composer, and realtime delivery. Optimistic send, retry on failure, scroll to latest, unread counts that clear when a thread is opened. Admins can create channels and add or remove members.

**Schedule.** One master schedule that only admins can edit. Members see only events tagged to their teams or marked for everyone, grouped by day with time, title, place, person in charge and a "For:" line. Admins get a **My schedule / Full master** switch and **+ Add event**.

**Add event (admin).** Name, day, time, place, person in charge, and "Show on the schedule of" team chips (multi-select, with an Everyone shortcut). Admins always see every event. Saving inserts the event in time order and shows a toast naming who can see it.

**Tasks.** Members see tasks assigned to them with a checkbox, title, due date and owner. Admins see all tasks and an **+ Assign task** button. Completed tasks show struck through.

**People (More).** Every member with initials avatar, role title, "In charge of", and message and call buttons. Admins get a dashed **+ Invite someone** button.

**Invite someone (admin).** The form and result screen described under Roles. Result screen shows the link, a summary (role, chats, number of events, powers), **Copy link**, **Preview what they will see** (runs the member onboarding with this invite's settings) and **Create another invite**.

**Venue (More).** The floor plan with numbered, tappable pins. Selecting a pin shows its name, note and person in charge. Admins get **Edit layout**. Details are under Venue and floor plan.

**Music (More).** A list of songs with filter tabs All, Must, Avoid, Requests. Everyone can suggest a song. Admins and the music master can tap a song's tag to cycle Request, Must play, Do not play. Everyone else sees the tag read-only.

**Settings (More).** Everyone gets per-type notification switches: chat messages, announcements, schedule changes, task assignments. Admins also get **Wedding colors**: six preset palettes (Sage garden, Dusty blue, Terracotta, Burgundy, Midnight navy, Lavender plum, each an accent plus a background tint) and a custom accent picker with a hex field, a live preview card, and a reset to the default. The palette is saved on the wedding and applies to every member's app in realtime. Guard readability: if a chosen accent has less than 4.5:1 contrast against white, darken it automatically, tell the admin, and show the contrast ratio.

**Empty, loading and error states.** Design each one, in the same visual style. No blank screens.

**Accessibility.** Real buttons, links and inputs, visible focus, 44px minimum touch targets, text contrast of 4.5:1 or better, labels on every icon-only control.

## Design system

Modern and minimal: warm neutral ground, near-black text, one accent color, editorial serif headings. Define these as CSS variables and use them everywhere. The accent must be changeable per wedding.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#FAF8F5` | App background |
| `--surface` | `#FFFFFF` | Cards, inputs, tab bar |
| `--ink` | `#1C1B1A` | Primary text |
| `--ink-2` | `#4A463F` | Secondary text |
| `--muted` | `#6B665E` | Captions, eyebrows, meta |
| `--line` | `#E8E4DD` | Card borders, dividers |
| `--line-strong` | `#D9D4CB` | Input borders, outlined chips |
| `--segment` | `#EFEBE4` | Segmented-control track |
| `--accent` | `#2F5D50` | Primary buttons, selected chips, active tab |
| `--accent-tint` | accent at 12% opacity | Avatars, soft badges |

**Type.** Inter (400, 500, 600) for UI. Instrument Serif for display headings: 36px for screen titles, 42 to 56px for couple names. Body 14 to 15px, captions 12 to 13px, eyebrow labels 11px uppercase with 0.12em tracking.

**Shape and spacing.** Cards use a 14px radius with a 1px `--line` border and no shadow. Primary buttons are 52px tall with a 14px radius. Chips are pills (22px radius), at least 44px tall. Screen padding is 20px, section gaps 14 to 22px. Selected chips fill with the accent and white text; unselected chips are white with a `--line-strong` border.

**State styling.** Never rely on hue alone. A do-not-play song uses a dark ink fill, a must-play song uses the accent fill, and a request uses an outline. Toasts are `--ink` with white text, bottom-anchored above the tab bar.

**Layout.** Designed at 390 by 844. On wider screens, center the app in a 480px column with the same chrome. No dark mode in v1, but keep every color a token so it can be added.

**Wedding colors.** `--accent` and `--bg` come from the wedding's saved theme, not from code; the couple sets them in Settings. Derive the rest: `--accent-tint` is the accent at 12% opacity, and text on the accent is always white, so the accent must keep at least 4.5:1 contrast against white (darken it automatically when it does not). Neutral inks and lines stay fixed in v1. Apply the theme by setting CSS variables on the root element, so a change repaints every screen on every device without a reload. Ship these six presets, matching the prototype:

| Preset | Accent | Background |
| --- | --- | --- |
| Sage garden (default) | `#2F5D50` | `#FAF8F5` |
| Dusty blue | `#3F5F7A` | `#F6F8FA` |
| Terracotta | `#A4533A` | `#FBF7F3` |
| Burgundy | `#7A2E3F` | `#FBF6F6` |
| Midnight navy | `#1F3250` | `#F7F7F5` |
| Lavender plum | `#5E4B8B` | `#F8F7FB` |

## Prototype screens

Screenshots of the clickable prototype live in `docs/prototype/`. **Open every one of them with your image viewer before writing any UI code.** They are the source of truth for layout, spacing, type, color and tone. The written Screens section is the source of truth for behavior. If they disagree, the screenshot wins on looks and the text wins on behavior.

| File | Screen |
| --- | --- |
| `home.png` | Home |
| `post.png` | Post announcement |
| `chats_list.png` | Chat list |
| `chats_group.png` | Chat thread |
| `schedule.png` | Schedule |
| `tasks.png` | Tasks |
| `more.png` | More |
| `people.png` | People |
| `invite_link.png` | Invite screen |
| `venue.png` | Venue |
| `music.png` | Music |
| `settings.png` | Settings |

These screens have no screenshot, so build them from the written description in the same visual style as their nearest neighbor: Add event, the invite result screen, the four-step member onboarding, the manual floor plan editor, and every empty, loading and error state.

## Repository, commands and local setup

```text
/
  package.json            npm workspaces, root scripts
  docker-compose.yml      Postgres 16 only
  .env.example            every variable, safe defaults
  DECISIONS.md            every judgment call you make
  README.md               setup, scripts, architecture in one page
  docs/prototype/         screenshots (read-only reference)
  shared/                 zod schemas, shared types, config.ts (APP_NAME, palettes)
  server/
    prisma/               schema.prisma, migrations, seed.ts
    src/
      index.ts            Express app, Socket.IO, static client
      policy/             ALL authorization logic (pure functions)
      routes/             one router per resource
      realtime/           socket handlers
      adapters/           email, sms, push, storage (interface + dev + real)
      lib/                sessions, tokens, time helpers
    test/                 Vitest unit tests, Supertest permission matrix
  client/
    src/                  pages, components, hooks, api client, theme
    e2e/                  Playwright tests
```

Root scripts, all of which must work from a fresh clone:

| Command | Does |
| --- | --- |
| `npm install` | Installs every workspace |
| `npm run db:up` | Starts Postgres with docker-compose |
| `npm run db:migrate` | Applies Prisma migrations |
| `npm run db:seed` | Loads the sample wedding (see Seed data) |
| `npm run dev` | Runs server and client with hot reload; client proxies `/api` and `/socket.io` to the server |
| `npm test` | Vitest and Supertest suites |
| `npm run e2e` | Playwright against a freshly seeded database |
| `npm run build` | Builds the client and compiles the server |
| `npm start` | Runs the built server, which also serves the built client |

`.env.example` must include: `DATABASE_URL`, `SESSION_SECRET`, `PUBLIC_URL`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `STORAGE_DRIVER` (`local` or `s3`) with its S3 settings, `EMAIL_DRIVER` (`console` or `resend`), `SMS_DRIVER` (`console` or `twilio`), the matching provider keys, `ENABLE_DEV_LOGIN`, and `ANTHROPIC_API_KEY` (optional). Generate working dev VAPID keys in a setup script so push works locally. Dev drivers print codes and messages to the server log. `ENABLE_DEV_LOGIN` must default to false in production and be ignored when `NODE_ENV=production`.

Use a single TypeScript strict config shared across workspaces, ESLint and Prettier, and `zod` schemas in `shared/` as the only definition of request and response shapes.

## API and realtime contract

JSON over HTTP under `/api`, cookie session, every body and response validated with the `zod` schemas in `shared/`. Errors are `{ "error": { "code": "...", "message": "..." } }` with 400 (validation), 401 (no session), 403 (not allowed), 404 (not found or not visible to you), 409 (conflict), 429 (rate limited). Use 404 rather than 403 when revealing that something exists would leak information. Lists that can grow (messages) use cursor pagination. Build exactly these routes; add others only if you need them.

| Route | Who | Notes |
| --- | --- | --- |
| `POST /api/setup` | Public, once | Needs `SETUP_TOKEN`. Only works when no wedding exists. Creates the wedding, the first admin, default teams and the Everyone channel, and starts a session |
| `GET /api/invites/:token/preview` | Public | Couple names, date, venue, role title, channel count, event count. 404 if expired, revoked or used |
| `POST /api/auth/join/:token` | Public | `{ displayName, phone? }`. Consumes the invite, creates the member with preset channels and teams, starts a session |
| `POST /api/auth/recover/start` | Public | `{ email or phone }`. Always returns 204. Sends a 6-digit code through the email or SMS adapter |
| `POST /api/auth/recover/verify` | Public | `{ identifier, code }`. Starts a session for the matching member |
| `POST /api/auth/logout` | Member | Ends this device's session |
| `GET /api/me` | Member | Member, wedding with theme, permission flags, unread counts per channel |
| `PATCH /api/me` | Member | Name, phone, email, notification preferences |
| `GET /api/people` | Member | Everyone with role title, in-charge-of, and contact details |
| `PATCH /api/members/:id` | Admin | Role title, in-charge-of, flags, teams, channels. Emits `access:changed` |
| `DELETE /api/members/:id` | Admin | Revokes the member's sessions and access |
| `GET /api/teams`, `POST /api/teams` | Member, Admin |  |
| `GET /api/channels` | Member | Only channels the member belongs to |
| `POST /api/channels`, `PATCH /api/channels/:id` | Admin | Create, rename, change members |
| `POST /api/channels/:id/read` | Member | `{ upTo }`. Clears unread |
| `PUT /api/channels/:id/mute` | Member | `{ muted }` |
| `GET /api/channels/:id/messages` | Channel member | `?before=<cursor>&limit=50`, newest first |
| `POST /api/channels/:id/messages` | Channel member | `{ body, clientId }`. Idempotent on `clientId` |
| `GET /api/invites`, `POST /api/invites`, `DELETE /api/invites/:id` | Admin | Create returns `{ id, url }`. Delete revokes |
| `GET /api/announcements` | Member | Only those aimed at the member's teams, pinned first, newest first |
| `POST /api/announcements`, `PATCH`, `DELETE` | Admin | `{ title, body, teamIds, pinned, notify }`. Empty `teamIds` is refused |
| `GET /api/events?scope=mine\|all` | Member (`all`: Admin) | Sorted by day, then start time |
| `POST /api/events`, `PATCH`, `DELETE` | Admin | `{ day, startTime, title, place, leadName, leadMemberId?, visibleToAll, teamIds }` |
| `GET /api/tasks` | Member | Own tasks. Admin gets all |
| `POST /api/tasks`, `DELETE` | Admin | `{ title, dueDate, assigneeId }` |
| `PATCH /api/tasks/:id` | Assignee or Admin | Assignee may change only `done` |
| `GET /api/songs`, `POST /api/songs` | Member | New songs start as `request` |
| `PATCH /api/songs/:id`, `DELETE` | Admin or music master | `{ status: request, must, dnp }` |
| `GET /api/venue` | Member | Image URL, optional vector SVG, pins |
| `POST /api/venue/upload` | Admin | Multipart original file plus the browser-rendered PNG |
| `PUT /api/venue/pins` | Admin | Replaces the full pin set |
| `POST /api/venue/redraw`, `.../accept`, `.../revert` | Admin | Only when `ANTHROPIC_API_KEY` is set |
| `PUT /api/wedding/theme` | Admin | `{ accent, bg, paletteKey }`. Server rejects or darkens an accent below 4.5:1 against white |
| `GET /api/push/public-key`, `PUT /api/push/subscription`, `DELETE /api/push/subscription` | Member |  |
| `GET /dev/login/:persona` | Dev only | Needs `ENABLE_DEV_LOGIN=true` and a non-production environment |

**Socket.IO.** Authenticate the socket with the session cookie. On connect, join rooms `wedding`, `member:<id>` and one `channel:<id>` per channel the member belongs to.

| Direction | Event | Payload |
| --- | --- | --- |
| Client to server | `message:send` | `{ channelId, body, clientId }` with an acknowledgement `{ ok, message }` |
| Client to server | `channel:read` | `{ channelId, upTo }` |
| Server to client | `message:new` | The message, to the channel room |
| Server to client | `announcement:changed`, `event:changed`, `task:changed`, `song:changed`, `venue:changed` | `{ id }`. The client refetches through TanStack Query |
| Server to client | `theme:changed` | `{ accent, bg, paletteKey }`. The client repaints with no reload |
| Server to client | `access:changed` | Sent to one member. Client refetches `/api/me` and the server rejoins their rooms |

## Behavior details that are easy to get wrong

**Sessions.** A session is a random 32-byte token in an httpOnly, `SameSite=Lax`, `Secure` (in production) cookie, valid 180 days and renewed on use. Store only its SHA-256 hash. One member can have several sessions, one per device. Logout ends only the current one. Revoking a member ends them all. State-changing requests accept only `application/json`, which with `SameSite=Lax` is the CSRF defense.

**Invites.** The token is 32 random bytes, shown once in the URL (`PUBLIC_URL/join/<token>`), stored as a hash, single use, valid 30 days, revocable. The preview route never consumes it. Joining is atomic: create the member, attach the preset channels and teams, mark the invite used, and start the session in one transaction, so a double tap cannot create two members. Opening the link on a device that already has a session for this wedding should show a short "You're already in" screen instead of joining again.

**Recovery.** Codes are 6 digits, valid 10 minutes, stored hashed, and limited to 5 attempts per code and 5 requests per hour per identifier. Respond identically whether or not the identifier exists. In dev, the console adapters print the code to the server log.

**Time.** Events store a wedding-local calendar date and a wall-clock start time with no time zone conversion, and display exactly as entered. The wedding has a `timezone` used only to decide what "today" and "up next" mean. The "Up next for you" card shows the member's next visible event whose start has not passed, else the first one. Accept times like `3:30 PM`, `3:30pm`, `15:30`; reject anything else with a clear message.

**Chat.** Messages are plain text up to 4,000 characters, rendered as escaped text with links made clickable. Send optimistically with a client-generated `clientId`; the server treats a repeated `clientId` as the same message. Show failed sends with a retry button. Unread count per channel is messages after `last_read_at` from other people; opening a thread marks it read up to its newest message. Load the newest 50 messages and fetch older ones on scroll up. After a socket reconnect, refetch anything newer than the last message the client holds.

**Notifications.** Send a push only for: a new chat message in an unmuted channel the recipient is not currently viewing; an announcement with `notify` on, to its audience; an event the recipient can see being added, moved or removed; a task assigned to the recipient. Respect each member's four preference switches. Never push to the author. Delete a push subscription when the push service answers 404 or 410. Push text is short and has no private content beyond the sender name and the first 80 characters of a message.

**Theme.** Store `accent` and `bg` on the wedding. The client writes them to CSS variables on `document.documentElement` and derives `--accent-tint` as the accent at 12% opacity. On `theme:changed` repaint immediately. Cache the last theme in `localStorage` and apply it before first paint to avoid a color flash.

**Validation and safety.** Rate limit auth routes and message sending. Escape all user text. Limit uploads to 15 MB and to PDF, PNG, JPEG or WebP, checking the file's real type, not only its extension. Log with `pino` and never log tokens or codes in production. Trim and length-limit every string field. Return the same 404 for "does not exist" and "not visible to you".

## Venue and floor plan

**Upload.** An admin uploads a PDF, PNG, JPEG or WebP. For a PDF, render page 1 in the browser with `pdfjs-dist` to a PNG at about 2000 px wide and upload both the original and the PNG. Store both through the storage adapter. Replacing the plan keeps the pins.

**Viewing.** Show the plan image with pinch zoom and drag. Pins are numbered circles placed by percentage `x` and `y` of the image so they stay correct at any size. Tapping a pin shows its name, note and person in charge in a card below, as in `venue.png`.

**Manual editor (admin, required).** An **Edit layout** mode: tap the plan to add a pin, drag to move it, tap a pin to edit its name, note and person in charge, delete a pin, save or cancel. Saving replaces the pin set in one request. This path must work fully with no API key.

**Styled version (admin, optional).** Always keep the original upload. Offer a toggle between **Original** and **App style**.

1. Instant, no AI: render the PNG in the app palette with CSS filters so it reads as monochrome in the accent color on the `--bg` background. Do this for every upload.
2. AI redraw, only when `ANTHROPIC_API_KEY` is set: a **Redraw in app style** button sends the PNG to the Anthropic API from the server with a vision-capable model and asks for one simplified SVG (walls, rooms, doors, tables, labels) using only `currentColor`, the CSS variables for accent and background, and no scripts or external references. Sanitize the SVG on the server (allow only a safe list of elements and attributes), show a preview, and let the admin **Accept** or **Revert**. On any failure, keep the original and show a plain error. Read the model name from an environment variable `REDRAW_MODEL` with a sensible default, and write the prompt in one file so it can be tuned.

Pins sit above whichever version is showing. Nothing else in the app may depend on the redraw.

## Build plan

Build the whole app in one run. The order below follows dependencies, so each step builds on a working one. It is not a set of approval gates: never stop to ask, never wait for a reply, never skip a step.

**Rules for the run**

- Run `git init` first and commit after every step with a clear message. Do not push anywhere.
- The app must install, migrate, seed and start after every step. If a step's tests fail, fix them before moving on.
- No stubs, no `TODO` placeholders, no fake data in the UI beyond the seed, no lorem ipsum. Every screen in the Screens section works end to end.
- When something is ambiguous, pick the simplest option that matches the prototype, add one line to `DECISIONS.md`, and continue.
- When a library misbehaves, switch to the simplest working approach rather than debugging for long, and note it in `DECISIONS.md`.
- Do not add features outside this document.

**Order**

1. **Read.** Open every screenshot in `docs/prototype/`. Read this whole document. Create `DECISIONS.md`.
2. **Scaffold.** Monorepo, TypeScript, ESLint, Prettier, `docker-compose`, `.env.example`, root scripts, Tailwind with the design tokens and fonts, theme provider, app shell with the five-tab bar and routes, PWA manifest and service worker.
3. **Database.** Prisma schema for every table in the data model plus `sessions`, `recovery_codes` and `audit_log`; migrations; `prisma/seed.ts` loading the sample wedding.
4. **Server core.** Config, logging, error handling, rate limits, session handling, the four adapters with dev and real drivers, and the `policy/` module with unit tests for every function.
5. **Auth and invites.** Setup, invite create, preview and join, recovery, dev login, logout, `GET /api/me`. Tests for expiry, revocation, single use and double-tap joins.
6. **People, teams, channels and chat.** REST routes, the socket server, unread counts, mute, optimistic-send idempotency. Permission-matrix tests over HTTP and sockets.
7. **Core client.** Onboarding flow, Home, Chat list and thread with realtime, People, Create invite and result screens.
8. **Announcements, schedule, tasks.** Routes, push sending, and the Post announcement, Schedule, Add event and Tasks screens.
9. **Music, venue, settings.** Song routes and screen, venue upload, viewer, pin editor, styled version and optional AI redraw, Settings with the palette picker and notification switches, live theme updates.
10. **Polish.** Offline caching for schedule, people and announcements, empty, loading and error states, keyboard and screen-reader pass, 44px targets, contrast check.
11. **Verify.** Run `npm test` and `npm run e2e` until green. Run `npm run build` and `npm start`, then smoke-test the production build against the seed.
12. **Document.** Write `README.md` (setup, scripts, architecture, how to deploy the Docker image, how to create a real wedding with `SETUP_TOKEN`) and finish `DECISIONS.md`.

## Seed data, tests and definition of done

**Seed.** `db:seed` creates the sample wedding from the prototype: Alex and Sam, Saturday June 12 2027, The Orchard House, timezone `America/Denver`. Teams: Bridesmaids, Groomsmen, Catering & setup. Channels: Everyone, Bridesmaids, Groomsmen, Shower planning, Catering & setup. Members: Alex (admin), Priya (planner, admin), Maya (Maid of Honor), Theo (Groomsman), Jonah (Best man, music master), Rosa (family helper, catering), Dan (family helper, emcee). Also seed the announcements, the nine events (Friday rehearsal dinner plus Saturday from hair and makeup to dancing), the tasks, the songs, a placeholder floor plan with five pins, and one pending invite. With `ENABLE_DEV_LOGIN=true`, `/dev/login/alex`, `/maya`, `/theo`, `/rosa` and `/jonah` each start a session as that member so every role can be tried in seconds.

**Tests that must exist and pass**

| Layer | What it proves |
| --- | --- |
| Vitest, policy | Every function in `policy/` for every role, including the edge cases: admin sees all, member with no teams sees only everyone-events, music master but not admin can set song status |
| Supertest, permission matrix | For each route in the contract and each of the five seeded roles: the allowed ones succeed, the others return 403 or 404. A Groomsman cannot read Bridesmaids messages, announcements or channel membership; a Bridesmaid never receives a Groomsmen-only event |
| Supertest, invites | Preview does not consume; join is single use; expired and revoked tokens fail; two simultaneous joins create one member |
| Supertest, recovery | Code expiry, attempt limit, identical responses for unknown identifiers |
| Socket tests | A message reaches only members of its channel; `clientId` repeats do not duplicate; `access:changed` rejoins rooms |
| Playwright | Join by invite link and finish onboarding as the Maid of Honor; post an announcement to Bridesmaids and Groomsmen and see it as both roles and not as the catering helper; add an event for Groomsmen only and confirm a Bridesmaid cannot see it; send a chat message between two browser contexts in under a second; mark a task done and reload; change the palette in one context and see the other repaint without a reload; upload a floor plan, add a pin and view it as a member |

**Definition of done.** All of the following are true when you stop:

- A fresh clone runs with `npm install`, `npm run db:up`, `npm run db:migrate`, `npm run db:seed`, `npm run dev`, and nothing else.
- `npm test`, `npm run e2e` and `npm run build` all pass with no skipped tests.
- `npm start` serves the built app, and a phone can install it to the Home Screen.
- Every screen in the screenshots exists and matches them, and every screen without a screenshot exists in the same style.
- No file contains `TODO`, `FIXME`, `lorem` or hard-coded secrets.
- `README.md` and `DECISIONS.md` are complete.

**Final message.** End with a short report: what was built, the exact commands to run it, which dev logins to try, every entry in `DECISIONS.md` in one line each, and anything that could not be completed and why.

## Out of scope for v1

Do not build these. Do keep the schema and code open to them where it costs nothing.

- Expense splitting and any payments or billing.
- A guest-facing wedding website, RSVPs and registry.
- A "day-of mode" with live Now/Next cards and cascading delay alerts. The schedule in v1 is a master schedule with per-role views.
- Native iOS and Android apps.
- Spotify or Apple Music integration, and guest QR-code song requests.
- Seating charts and table assignments.
- Multi-wedding signup, self-serve onboarding and pricing. The data model is ready for it; the product is not.
- Email and SMS notifications. Push only. SMS is used solely for account-recovery codes.
- Message attachments, reactions, threads and message editing.

## Decisions already made

Do not ask about these. Use the default, record it in `DECISIONS.md`, and move on.

- **Product name:** one constant, `APP_NAME` in `shared/config.ts`, default "Party of Honor". It is a placeholder the owner can change in one line.
- **Domain:** none. Use relative URLs and a `PUBLIC_URL` environment variable for links in invites and push messages.
- **Email and SMS:** provider interfaces with a dev adapter that prints codes to the server log. Real Resend and Twilio adapters are implemented and switch on only when their keys are set.
- **Chat history retention:** keep everything, no auto-delete.
- **Claude API key for the floor plan redraw:** optional `ANTHROPIC_API_KEY`. Without it the redraw button is hidden and the manual editor is the only path.
- **Anything not covered here:** choose the simplest option that matches the prototype, add a line to `DECISIONS.md`, and continue.

## Mockups

Refer to the prototypes folder for a view of the mockups.