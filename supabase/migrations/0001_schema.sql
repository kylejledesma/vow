-- Vow schema, Phase 0.
-- Every table (besides `weddings`) carries wedding_id so multi-tenant launch
-- needs no rewrite, per the "built for one wedding now, many later" principle.

create extension if not exists "pgcrypto";

create table weddings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  couple_names text not null,
  date date not null,
  venue_name text,
  timezone text not null default 'America/Denver',
  theme_accent text not null default '#2F5D50',
  theme_background text not null default '#FAF8F5',
  theme_palette_key text not null default 'sage_garden',
  created_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  display_name text not null,
  phone text,
  role_title text not null default 'Guest',
  is_admin boolean not null default false,
  is_music_master boolean not null default false,
  notif_prefs jsonb not null default '{
    "chat_messages": true,
    "announcements": true,
    "schedule_changes": true,
    "task_assignments": true
  }'::jsonb,
  created_at timestamptz not null default now()
);

create table teams (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table team_members (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (team_id, member_id)
);

create table channels (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  name text not null,
  kind text not null default 'custom' check (kind in ('all', 'team', 'custom')),
  created_at timestamptz not null default now()
);

create table channel_members (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  channel_id uuid not null references channels(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  muted boolean not null default false,
  last_read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (channel_id, member_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  channel_id uuid not null references channels(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  title text not null,
  body text not null,
  author_id uuid not null references members(id) on delete cascade,
  pinned boolean not null default false,
  notify boolean not null default false,
  created_at timestamptz not null default now()
);

create table announcement_teams (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  announcement_id uuid not null references announcements(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  unique (announcement_id, team_id)
);

create table events (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  day date not null,
  start_time time not null,
  title text not null,
  place text,
  lead_name text,
  lead_member_id uuid references members(id) on delete set null,
  visible_to_all boolean not null default false,
  created_at timestamptz not null default now()
);

create table event_teams (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  event_id uuid not null references events(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  unique (event_id, team_id)
);

-- One-off individual tags, for events shown to a specific person without a team.
create table event_members (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  event_id uuid not null references events(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  unique (event_id, member_id)
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  title text not null,
  due_date date,
  assignee_id uuid references members(id) on delete set null,
  done boolean not null default false,
  done_at timestamptz,
  created_by uuid not null references members(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table songs (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  title text not null,
  artist text,
  suggested_by uuid not null references members(id) on delete cascade,
  status text not null default 'request' check (status in ('request', 'must', 'dnp')),
  created_at timestamptz not null default now()
);

create table venues (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  name text not null,
  source_file_path text,
  rendered_image_path text,
  vector_svg text,
  created_at timestamptz not null default now()
);

create table venue_pins (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  venue_id uuid not null references venues(id) on delete cascade,
  number int not null,
  x numeric not null,
  y numeric not null,
  name text not null,
  note text,
  lead_member_id uuid references members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table invites (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  token_hash text not null unique,
  invitee_name text not null,
  role_title text not null,
  preset jsonb not null default '{}'::jsonb, -- { channels: uuid[], teams: uuid[], is_admin, is_music_master }
  expires_at timestamptz not null,
  accepted_member_id uuid references members(id) on delete set null,
  revoked_at timestamptz,
  created_by uuid not null references members(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references weddings(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null,
  user_agent text,
  created_at timestamptz not null default now()
);

-- Indexes on foreign keys used in RLS policies and common lookups.
create index on members (wedding_id);
create index on members (user_id);
create index on team_members (wedding_id, team_id);
create index on team_members (member_id);
create index on channel_members (wedding_id, channel_id);
create index on channel_members (member_id);
create index on messages (channel_id, created_at);
create index on announcement_teams (announcement_id);
create index on announcement_teams (team_id);
create index on events (wedding_id, day, start_time);
create index on event_teams (event_id);
create index on event_teams (team_id);
create index on event_members (event_id);
create index on event_members (member_id);
create index on tasks (wedding_id, assignee_id);
create index on songs (wedding_id, status);
create index on venue_pins (venue_id);
create index on invites (wedding_id);
create index on push_subscriptions (member_id);
