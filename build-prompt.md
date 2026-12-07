# Wedding Party App: Claude Code Build Prompt

Nov 28, 2026 · @Kyle

> **How to use:** paste everything below this line into Claude Code as the first message of an empty repository. Put screenshots of the clickable prototype in `/docs/prototype/` first, and give Claude Code the prototype link as a reference.

## Mission

Build a mobile-first PWA that is the single coordination hub for a wedding party. It replaces the scattered group texts, Messenger threads and WhatsApp groups with one app that has native group chat, plus separate, always-current tabs for announcements, a role-filtered schedule, tasks, contacts, a venue floor plan and a wedding playlist.

It is a **role-aware command center**: every person sees only the chats, schedule events, announcements and tasks that apply to them, and the couple and planner control who gets what.

## Principles you must follow

1. **Chat is for chatting; facts live elsewhere.** Announcements, schedule, people, venue and music are structured and pinned, never buried in a chat scroll.
2. **Joining is one tap.** An invite link signs a person in with no password and no app-store download, and lands them in the right chats and schedule.
3. **Everyone sees only their own slice.** Access is enforced in the database with row-level security, not only in the UI.
4. **Calm notifications.** Push only for things that affect the recipient. Every push type can be muted.
5. **Built for one wedding now, many later.** Single-wedding behavior in v1, but every table carries `wedding_id` so multi-tenant launch needs no rewrite.
6. **Work in phases.** Finish a working, deployed, demoable phase before starting the next. Stop at each phase gate and wait for approval.

## Tech stack

Use this stack unless you find a concrete blocker, in which case stop and tell me before substituting.

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js (App Router) + TypeScript | One codebase for the PWA, server routes and invite links |
| Styling | Tailwind CSS with design tokens as CSS variables | Fast, and the accent color must be swappable per wedding |
| Database, auth, realtime | Supabase (Postgres, Auth, Realtime, Storage) | Realtime chat, row-level security and file storage with no custom backend |
| Auth | Supabase anonymous sign-in bound to an invite, with optional email magic link or SMS code to recover the account | Frictionless join, but a person can recover access on a new phone |
| PWA | Web app manifest + service worker (Serwist) | Install to home screen, offline read of schedule and contacts |
| Push | Web Push (VAPID) sent from a server route or Supabase Edge Function | Needed for announcements and schedule alerts. On iPhone it only works after the app is added to the Home Screen, so the join flow must prompt for that |
| Floor plans | `pdf.js` to render uploaded PDFs to an image, SVG overlay for pins | Phase 3 |
| AI floor plan redraw | Claude API with vision, returning a simplified SVG | Phase 3, behind a feature flag |
| Hosting | Vercel (app) + Supabase (backend) | Zero-ops for a first wedding |
| Tests | Vitest for logic, Playwright for end-to-end flows, SQL tests for row-level security | Permissions are the highest-risk part |

Keep secrets in environment variables, never in the repo. Provide `.env.example` and a README with setup steps.

## Roles, invites and permissions

There are no hard-coded roles. Each member has a **role title** (free text such as Maid of Honor, Emcee, Setup Crew, Vendor), membership in **teams** and **channels**, and two permission flags. Roles in the prototype are only presets for the invite form.

**Permission flags**

- `is_admin` (couple, planner, co-admin): edit schedule, post announcements, create invites and channels, assign tasks, edit the floor plan, manage everyone's access.
- `is_music_master`: may mark songs must-play or do-not-play. Admins can always do this.

**What every member can do:** read people and contacts, chat in channels they belong to, read events tagged to their teams or marked for everyone, read announcements aimed at their teams, tick their own tasks, suggest songs, view the venue.

**Teams** are named groups used for targeting: Bridesmaids, Groomsmen, Catering & setup, plus any the couple adds. A team can be the audience of an announcement or the tag on an event. **Channels** are chat rooms with their own membership (for example Shower planning has no matching schedule team).

**Invite flow (admin side).** An admin creates an invite with: invitee name, role title, channels to join, teams (which drive schedule and announcements), music-master switch, co-admin switch. Presets fill these in: Maid of Honor, Best man, Bridesmaid, Groomsman, Family helper, Vendor, Planner. The invite produces a one-time link like `/join/<token>`. Invites expire after 30 days and can be revoked. The admin sees a Recent invites list with Pending and Joined status.

**Invite flow (member side).** Four steps: welcome (couple, date, venue, role), quick setup (name, optional mobile number), what you get (channel list, number of schedule events, tasks), and stay in the loop (notifications switch, Add to Home Screen instructions). Finishing creates the member, attaches the preset channels and teams, and opens the app at Home. The person never picks channels or teams.

**Security rules.** Enforce everything with Postgres row-level security keyed on `auth.uid()` and the member's team and channel membership. The UI hides what a user cannot do, but the database must refuse it. Write SQL tests that prove, for example, that a Groomsman cannot read a Bridesmaids-only announcement or channel message, and that only admins and music masters can change a song's status.

## Data model

Postgres via Supabase migrations. Every table has `id uuid`, `wedding_id`, `created_at`. Treat this as the starting design, and tell me if you find a better one.

| Table | Key columns | Notes |
| --- | --- | --- |
| `weddings` | name, couple\_names, date, venue\_name, timezone, theme (accent, background, palette key) | One row in v1 |
| `members` | user\_id, display\_name, phone, role\_title, is\_admin, is\_music\_master, notif\_prefs | One per person, linked to the auth user |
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
| `venues` | name, source\_file\_path, rendered\_image\_path, vector\_svg | Phase 3 |
| `venue_pins` | venue\_id, number, x, y, name, note, lead\_member\_id | x and y as percentages of the plan |
| `invites` | token\_hash, role\_title, preset (channels, teams, flags), expires\_at, accepted\_member\_id, revoked\_at | Store only a hash of the token |
| `push_subscriptions` | member\_id, endpoint, keys, user\_agent | One per device |

Create indexes on `(channel_id, created_at)` for messages and on foreign keys used in policies. Seed a sample wedding (the one in the prototype: Alex and Sam, Sat Jun 12 2027, The Orchard House) with the same people, channels, events, tasks and songs so every screen can be demoed.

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

**Venue (More).** The floor plan with numbered, tappable pins. Selecting a pin shows its name, note and person in charge. Admins get **Edit layout**. Phase 3 details below.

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

## Build phases

**Before any code:** read the prototype screenshots, then reply with a short plan, the open questions you have, and the repo structure you propose. Wait for my go-ahead. After that, build one phase at a time. At the end of each phase: deploy a working build, run the tests, write a short demo checklist, and **stop for my approval** before starting the next phase. Do not stub features from later phases in the UI.

### Phase 0: Foundation

- Next.js and TypeScript project, Tailwind with the design tokens, Inter and Instrument Serif loaded, app shell with the five-tab bar, PWA manifest and service worker.
- Supabase project, migrations for the full schema above, row-level security policies, seed script for the sample wedding.
- CI running lint, type-check and tests. README with setup steps.
- **Done when:** the empty shell installs to a phone's Home Screen, the database migrates from scratch with one command, and the seed script produces the sample wedding.

### Phase 1: Invites, roles and realtime chat

- Couple sign-in (email magic link) and wedding creation.
- Create Invite screen, invite links, the four-step member onboarding, anonymous sign-in bound to the invite, optional recovery by email link or by a one-time SMS code, so the account can be reclaimed on another device.
- People screen, role titles, teams and channels, admin controls to change someone's access.
- Chat: channel list, threads, realtime messages, unread counts, mute, optimistic send.
- Web Push for new chat messages (respecting mute), with the Add to Home Screen prompt in onboarding.
- **Done when:** an admin invites two test users on two phones; each lands only in their channels; messages appear on the other phone within a second; a user in Groomsmen cannot read Bridesmaids messages even by calling the API directly (proven by a test).

### Phase 2: Home, announcements, schedule and tasks

- Home with pinned announcements and the "Up next for you" card.
- Post announcement flow with multi-select audience, pin and push switches.
- Master schedule with role-filtered views, Add event flow, My schedule and Full master switch for admins.
- Tasks with assignment, due dates and completion. Push when a task is assigned or an event the member can see is added or changed.
- Offline read access to schedule, people and announcements from the service worker cache. Settings screen with the wedding palette picker and per-type notification switches (details under Screens and behavior).
- **Done when:** an admin adds an event for Groomsmen only and a Bridesmaid never sees it; a post to Bridesmaids and Groomsmen reaches both and not the Catering helper; marking a task done survives a reload and reflects for admins; an admin picks a new palette and every screen on a second phone repaints to it without a reload.

### Phase 3: Music, venue and floor plan

- Music: song list, suggestions from anyone, Must play and Do not play controlled by admins and the music master, filters.
- Venue: admin uploads a PDF or image; render it to an image; numbered pins with name, note and person in charge; tap to inspect; admin manual editor to place, move and delete pins and to edit labels.
- **Experimental, behind a feature flag:** "Redraw in app style" sends the upload to the Claude API with vision and returns a simplified SVG (walls, rooms, tables, labels) that is re-colored with the design tokens. Always keep the original upload and let the admin revert. Do not make anything in phases 0 to 2 depend on it.
- **Done when:** a non-admin cannot change a song's status; a floor plan can be uploaded, pinned and viewed on a phone; the redraw flag can be turned on and off without data loss.

### Phase 4: Hardening and launch

- End-to-end Playwright tests for: invite and join, role-filtered schedule, multi-audience announcement, realtime chat, permission refusals.
- Accessibility pass (keyboard, screen reader labels, contrast), performance pass on a mid-range phone, error and empty states reviewed.
- Production deploy with a custom domain, environment checklist, backup and rollback notes, and a short admin guide for the couple.
- **Done when:** the full test suite is green and the couple can run the wedding from the app without developer help.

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

## Decisions I still need to make

Ask me about any of these when they first block you, and propose a default: the product name and domain, which SMS provider to use for recovery codes and who pays for it, the retention policy for chat history, and who owns the Claude API key for the optional floor plan redraw.

## Mockups

### Home
![Alt text](docs/prototype/home.png)

### Post Announcements
![Alt text](docs/prototype/post.png)

### Chat List
![Alt text](docs/prototype/chats_list.png)

### Chat Group
![Alt text](docs/prototype/chats_group.png)

### Schedule
![Alt text](docs/prototype/schedule.png)

### Tasks
![Alt text](docs/prototype/tasks.png)

### More
![Alt text](docs/prototype/more.png)

### People
![Alt text](docs/prototype/people.png)

### Invite Page
![Alt text](docs/prototype/invite_link.png)

### Venue
![Alt text](docs/prototype/venue.png)

### Music
![Alt text](docs/prototype/music.png)

### Settings
![Alt text](docs/prototype/settings.png)
