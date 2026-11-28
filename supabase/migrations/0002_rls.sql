-- Row-level security, Phase 0.
-- Every policy is keyed on auth.uid() resolved to a `members` row (and that
-- row's team/channel memberships), never on anything the client supplies.
-- Helper functions are SECURITY DEFINER with a locked-down search_path so
-- they can read `members`/`team_members`/`channel_members` regardless of the
-- caller's own RLS visibility into those tables.

create or replace function public.is_member_of_wedding(p_wedding_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.members
    where wedding_id = p_wedding_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_admin_for(p_wedding_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.members
    where wedding_id = p_wedding_id and user_id = auth.uid() and is_admin
  );
$$;

create or replace function public.is_music_master_for(p_wedding_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.members
    where wedding_id = p_wedding_id and user_id = auth.uid()
      and (is_music_master or is_admin)
  );
$$;

create or replace function public.member_id_for(p_wedding_id uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.members
  where wedding_id = p_wedding_id and user_id = auth.uid()
  limit 1;
$$;

create or replace function public.is_in_team(p_team_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.team_members tm
    join public.members m on m.id = tm.member_id
    where tm.team_id = p_team_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_in_channel(p_channel_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.channel_members cm
    join public.members m on m.id = cm.member_id
    where cm.channel_id = p_channel_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_announcement_visible(p_announcement_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.announcement_teams at
    join public.team_members tm on tm.team_id = at.team_id
    join public.members m on m.id = tm.member_id
    where at.announcement_id = p_announcement_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_event_visible(p_event_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    e.visible_to_all
    or exists (
      select 1
      from public.event_teams et
      join public.team_members tm on tm.team_id = et.team_id
      join public.members m on m.id = tm.member_id
      where et.event_id = e.id and m.user_id = auth.uid()
    )
    or exists (
      select 1
      from public.event_members em
      join public.members m on m.id = em.member_id
      where em.event_id = e.id and m.user_id = auth.uid()
    )
  from public.events e
  where e.id = p_event_id;
$$;

grant execute on function public.is_member_of_wedding(uuid) to authenticated;
grant execute on function public.is_admin_for(uuid) to authenticated;
grant execute on function public.is_music_master_for(uuid) to authenticated;
grant execute on function public.member_id_for(uuid) to authenticated;
grant execute on function public.is_in_team(uuid) to authenticated;
grant execute on function public.is_in_channel(uuid) to authenticated;
grant execute on function public.is_announcement_visible(uuid) to authenticated;
grant execute on function public.is_event_visible(uuid) to authenticated;

alter table weddings enable row level security;
alter table members enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
alter table channels enable row level security;
alter table channel_members enable row level security;
alter table messages enable row level security;
alter table announcements enable row level security;
alter table announcement_teams enable row level security;
alter table events enable row level security;
alter table event_teams enable row level security;
alter table event_members enable row level security;
alter table tasks enable row level security;
alter table songs enable row level security;
alter table venues enable row level security;
alter table venue_pins enable row level security;
alter table invites enable row level security;
alter table push_subscriptions enable row level security;

-- weddings ------------------------------------------------------------

create policy "members can read their wedding" on weddings
  for select using (is_member_of_wedding(id));

-- No existing member row can exist yet for a brand-new wedding, so insert is
-- open to any signed-in user; the wedding-creation request must insert the
-- founding admin's `members` row in the same transaction.
create policy "signed-in users can create a wedding" on weddings
  for insert with check (auth.uid() is not null);

create policy "admins can update their wedding" on weddings
  for update using (is_admin_for(id));

-- members -------------------------------------------------------------

create policy "members can read members in their wedding" on members
  for select using (is_member_of_wedding(wedding_id));

-- Invite-token joins are performed by a SECURITY DEFINER RPC (Phase 1) that
-- validates the token itself and bypasses this policy; it is intentionally
-- narrow here.
create policy "admins can add members" on members
  for insert with check (is_admin_for(wedding_id));

create policy "admins or the member themself can update" on members
  for update using (is_admin_for(wedding_id) or user_id = auth.uid());

create policy "admins can remove members" on members
  for delete using (is_admin_for(wedding_id));

-- teams -----------------------------------------------------------------

create policy "members can read teams" on teams
  for select using (is_member_of_wedding(wedding_id));

create policy "admins manage teams insert" on teams
  for insert with check (is_admin_for(wedding_id));

create policy "admins manage teams update" on teams
  for update using (is_admin_for(wedding_id));

create policy "admins manage teams delete" on teams
  for delete using (is_admin_for(wedding_id));

-- team_members ------------------------------------------------------------

create policy "members can read team rosters" on team_members
  for select using (is_member_of_wedding(wedding_id));

create policy "admins manage team_members insert" on team_members
  for insert with check (is_admin_for(wedding_id));

create policy "admins manage team_members delete" on team_members
  for delete using (is_admin_for(wedding_id));

-- channels ----------------------------------------------------------------

create policy "members can read channels they belong to" on channels
  for select using (is_admin_for(wedding_id) or is_in_channel(id));

create policy "admins manage channels insert" on channels
  for insert with check (is_admin_for(wedding_id));

create policy "admins manage channels update" on channels
  for update using (is_admin_for(wedding_id));

create policy "admins manage channels delete" on channels
  for delete using (is_admin_for(wedding_id));

-- channel_members -----------------------------------------------------------

create policy "members can read rosters of their channels" on channel_members
  for select using (is_admin_for(wedding_id) or is_in_channel(channel_id));

create policy "admins add channel members" on channel_members
  for insert with check (is_admin_for(wedding_id));

create policy "admins or the member update their membership row" on channel_members
  for update using (
    is_admin_for(wedding_id) or member_id = member_id_for(wedding_id)
  );

create policy "admins remove channel members" on channel_members
  for delete using (is_admin_for(wedding_id));

-- messages ------------------------------------------------------------------

create policy "channel members read messages" on messages
  for select using (is_in_channel(channel_id));

create policy "channel members post as themself" on messages
  for insert with check (
    is_in_channel(channel_id) and member_id = member_id_for(wedding_id)
  );

-- announcements ---------------------------------------------------------

create policy "members read announcements aimed at their teams" on announcements
  for select using (is_announcement_visible(id));

create policy "admins post announcements" on announcements
  for insert with check (
    is_admin_for(wedding_id) and author_id = member_id_for(wedding_id)
  );

create policy "admins update announcements" on announcements
  for update using (is_admin_for(wedding_id));

create policy "admins delete announcements" on announcements
  for delete using (is_admin_for(wedding_id));

-- announcement_teams -----------------------------------------------------

create policy "members read audience of visible announcements" on announcement_teams
  for select using (is_admin_for(wedding_id) or is_in_team(team_id));

create policy "admins set announcement audience insert" on announcement_teams
  for insert with check (is_admin_for(wedding_id));

create policy "admins set announcement audience delete" on announcement_teams
  for delete using (is_admin_for(wedding_id));

-- events ------------------------------------------------------------------

create policy "members read events visible to them" on events
  for select using (is_admin_for(wedding_id) or is_event_visible(id));

create policy "admins manage events insert" on events
  for insert with check (is_admin_for(wedding_id));

create policy "admins manage events update" on events
  for update using (is_admin_for(wedding_id));

create policy "admins manage events delete" on events
  for delete using (is_admin_for(wedding_id));

-- event_teams / event_members --------------------------------------------

create policy "members read event team tags they can see" on event_teams
  for select using (is_admin_for(wedding_id) or is_event_visible(event_id));

create policy "admins manage event_teams insert" on event_teams
  for insert with check (is_admin_for(wedding_id));

create policy "admins manage event_teams delete" on event_teams
  for delete using (is_admin_for(wedding_id));

create policy "members read event member tags they can see" on event_members
  for select using (is_admin_for(wedding_id) or is_event_visible(event_id));

create policy "admins manage event_members insert" on event_members
  for insert with check (is_admin_for(wedding_id));

create policy "admins manage event_members delete" on event_members
  for delete using (is_admin_for(wedding_id));

-- tasks ---------------------------------------------------------------------

create policy "assignees and admins read tasks" on tasks
  for select using (
    is_admin_for(wedding_id) or assignee_id = member_id_for(wedding_id)
  );

create policy "admins assign tasks" on tasks
  for insert with check (is_admin_for(wedding_id));

create policy "admins or the assignee update a task" on tasks
  for update using (
    is_admin_for(wedding_id) or assignee_id = member_id_for(wedding_id)
  );

create policy "admins delete tasks" on tasks
  for delete using (is_admin_for(wedding_id));

-- songs -----------------------------------------------------------------

create policy "members read songs" on songs
  for select using (is_member_of_wedding(wedding_id));

create policy "members suggest songs" on songs
  for insert with check (
    suggested_by = member_id_for(wedding_id)
    and (
      status = 'request'
      or is_admin_for(wedding_id)
      or is_music_master_for(wedding_id)
    )
  );

-- Status (and any other edit) is writable only by admins or the music master.
create policy "admins or music master update songs" on songs
  for update using (is_admin_for(wedding_id) or is_music_master_for(wedding_id));

create policy "admins delete songs" on songs
  for delete using (is_admin_for(wedding_id));

-- venues / venue_pins (Phase 3, schema ready now) -----------------------

create policy "members read venues" on venues
  for select using (is_member_of_wedding(wedding_id));

create policy "admins manage venues insert" on venues
  for insert with check (is_admin_for(wedding_id));

create policy "admins manage venues update" on venues
  for update using (is_admin_for(wedding_id));

create policy "admins manage venues delete" on venues
  for delete using (is_admin_for(wedding_id));

create policy "members read venue pins" on venue_pins
  for select using (is_member_of_wedding(wedding_id));

create policy "admins manage venue_pins insert" on venue_pins
  for insert with check (is_admin_for(wedding_id));

create policy "admins manage venue_pins update" on venue_pins
  for update using (is_admin_for(wedding_id));

create policy "admins manage venue_pins delete" on venue_pins
  for delete using (is_admin_for(wedding_id));

-- invites -----------------------------------------------------------------

-- Token redemption (by an anonymous, not-yet-a-member user) goes through a
-- SECURITY DEFINER RPC in Phase 1 that validates the hash/expiry itself and
-- bypasses this table's RLS; direct table access stays admin-only.
create policy "admins read invites" on invites
  for select using (is_admin_for(wedding_id));

create policy "admins create invites" on invites
  for insert with check (
    is_admin_for(wedding_id) and created_by = member_id_for(wedding_id)
  );

create policy "admins update invites" on invites
  for update using (is_admin_for(wedding_id));

create policy "admins delete invites" on invites
  for delete using (is_admin_for(wedding_id));

-- push_subscriptions ------------------------------------------------------

create policy "members read their own push subscriptions" on push_subscriptions
  for select using (member_id = member_id_for(wedding_id));

create policy "members register their own push subscriptions" on push_subscriptions
  for insert with check (member_id = member_id_for(wedding_id));

create policy "members update their own push subscriptions" on push_subscriptions
  for update using (member_id = member_id_for(wedding_id));

create policy "members delete their own push subscriptions" on push_subscriptions
  for delete using (member_id = member_id_for(wedding_id));
