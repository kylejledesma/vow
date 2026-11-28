-- Phase 1: wedding creation and the invite/join flow.
-- All of this is SECURITY DEFINER because the caller has no `members` row
-- (or the wrong one) at the moment these run — that's the whole problem
-- they solve — so each function re-validates everything it needs itself
-- rather than relying on the surrounding RLS policies.

-- Bootstraps a brand-new wedding plus its founding admin `members` row in one
-- transaction, so the "admins can add members" RLS policy (which requires an
-- existing admin) never has to see the chicken-and-egg case.
create or replace function public.create_wedding_with_admin(
  p_name text,
  p_couple_names text,
  p_date date,
  p_venue_name text,
  p_timezone text,
  p_display_name text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_wedding_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'already_a_member';
  end if;

  insert into public.weddings (name, couple_names, date, venue_name, timezone)
  values (p_name, p_couple_names, p_date, p_venue_name, coalesce(p_timezone, 'America/Denver'))
  returning id into v_wedding_id;

  insert into public.members (wedding_id, user_id, display_name, role_title, is_admin)
  values (v_wedding_id, auth.uid(), p_display_name, 'Couple', true);

  -- Every wedding gets its automatic "Everyone" channel, with the founder in it.
  insert into public.channels (wedding_id, name, kind)
  values (v_wedding_id, 'Everyone', 'all');

  insert into public.channel_members (wedding_id, channel_id, member_id)
  select v_wedding_id, c.id, m.id
  from public.channels c, public.members m
  where c.wedding_id = v_wedding_id and c.kind = 'all'
    and m.wedding_id = v_wedding_id and m.user_id = auth.uid();

  return v_wedding_id;
end;
$$;

grant execute on function public.create_wedding_with_admin(text, text, date, text, text, text) to authenticated;

-- Admin creates an invite. Only the hash is stored; the raw token is
-- returned once, for the admin to put in the link.
create or replace function public.create_invite(
  p_invitee_name text,
  p_role_title text,
  p_team_ids uuid[],
  p_channel_ids uuid[],
  p_is_admin boolean default false,
  p_is_music_master boolean default false,
  p_expires_days int default 30
) returns table (id uuid, token text)
language plpgsql security definer set search_path = ''
as $$
declare
  v_wedding_id uuid;
  v_admin_member_id uuid;
  v_token text;
  v_invite_id uuid;
begin
  select m.wedding_id, m.id into v_wedding_id, v_admin_member_id
  from public.members m
  where m.user_id = auth.uid() and m.is_admin
  limit 1;

  if v_wedding_id is null then
    raise exception 'not_an_admin';
  end if;

  v_token := encode(extensions.gen_random_bytes(20), 'hex');

  insert into public.invites (
    wedding_id, token_hash, invitee_name, role_title, preset, expires_at, created_by
  )
  values (
    v_wedding_id,
    encode(extensions.digest(v_token::bytea, 'sha256'), 'hex'),
    p_invitee_name,
    p_role_title,
    jsonb_build_object(
      'teams', coalesce(to_jsonb(p_team_ids), '[]'::jsonb),
      'channels', coalesce(to_jsonb(p_channel_ids), '[]'::jsonb),
      'is_admin', p_is_admin,
      'is_music_master', p_is_music_master
    ),
    now() + (p_expires_days || ' days')::interval,
    v_admin_member_id
  )
  returning invites.id into v_invite_id;

  return query select v_invite_id, v_token;
end;
$$;

grant execute on function public.create_invite(text, text, uuid[], uuid[], boolean, boolean, int) to authenticated;

-- Lets the (not yet signed in) invitee preview what they're joining, and
-- lets an admin re-run the same preview ("Preview what they will see").
-- Deliberately exposes only what the onboarding screens show — never the
-- token hash or other invites.
create or replace function public.get_invite_preview(p_token text)
returns table (
  valid boolean,
  reason text,
  wedding_name text,
  couple_names text,
  wedding_date date,
  venue_name text,
  theme_accent text,
  theme_background text,
  role_title text,
  is_admin boolean,
  is_music_master boolean,
  channel_names text[],
  event_count int
)
language plpgsql security definer set search_path = ''
as $$
declare
  v_invite public.invites%rowtype;
begin
  select * into v_invite from public.invites where token_hash = encode(extensions.digest(p_token::bytea, 'sha256'), 'hex');

  if v_invite is null then
    return query select false, 'not_found', null::text, null::text, null::date, null::text, null::text, null::text, null::text, null::boolean, null::boolean, null::text[], null::int;
    return;
  end if;
  if v_invite.revoked_at is not null then
    return query select false, 'revoked', null::text, null::text, null::date, null::text, null::text, null::text, null::text, null::boolean, null::boolean, null::text[], null::int;
    return;
  end if;
  if v_invite.expires_at < now() then
    return query select false, 'expired', null::text, null::text, null::date, null::text, null::text, null::text, null::text, null::boolean, null::boolean, null::text[], null::int;
    return;
  end if;
  if v_invite.accepted_member_id is not null then
    return query select false, 'already_used', null::text, null::text, null::date, null::text, null::text, null::text, null::text, null::boolean, null::boolean, null::text[], null::int;
    return;
  end if;

  return query
  select
    true,
    null::text,
    w.name,
    w.couple_names,
    w.date,
    w.venue_name,
    w.theme_accent,
    w.theme_background,
    v_invite.role_title,
    (v_invite.preset->>'is_admin')::boolean,
    (v_invite.preset->>'is_music_master')::boolean,
    (
      select coalesce(array_agg(c.name order by c.name), array[]::text[])
      from public.channels c
      where c.id in (
        select (elem)::uuid
        from jsonb_array_elements_text(coalesce(v_invite.preset->'channels', '[]'::jsonb)) as elem
      )
    ),
    (
      select count(*)::int
      from public.events e
      where e.wedding_id = v_invite.wedding_id
        and (
          e.visible_to_all
          or exists (
            select 1 from public.event_teams et
            where et.event_id = e.id
              and et.team_id in (
                select (elem)::uuid
                from jsonb_array_elements_text(coalesce(v_invite.preset->'teams', '[]'::jsonb)) as elem
              )
          )
        )
    )
  from public.weddings w
  where w.id = v_invite.wedding_id;
end;
$$;

grant execute on function public.get_invite_preview(text) to anon, authenticated;

-- Redeems an invite for the already (anonymously) signed-in caller: creates
-- their `members` row and attaches the preset teams/channels, atomically.
create or replace function public.redeem_invite(
  p_token text,
  p_display_name text,
  p_phone text default null
) returns table (member_id uuid, wedding_id uuid)
language plpgsql security definer set search_path = ''
as $$
declare
  v_invite public.invites%rowtype;
  v_member_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_invite from public.invites where token_hash = encode(extensions.digest(p_token::bytea, 'sha256'), 'hex');

  if v_invite is null then
    raise exception 'invalid_invite';
  end if;
  if v_invite.revoked_at is not null then
    raise exception 'invite_revoked';
  end if;
  if v_invite.expires_at < now() then
    raise exception 'invite_expired';
  end if;
  if v_invite.accepted_member_id is not null then
    raise exception 'invite_already_used';
  end if;
  if exists (select 1 from public.members where user_id = auth.uid() and members.wedding_id = v_invite.wedding_id) then
    raise exception 'already_a_member';
  end if;

  insert into public.members (wedding_id, user_id, display_name, phone, role_title, is_admin, is_music_master)
  values (
    v_invite.wedding_id,
    auth.uid(),
    p_display_name,
    p_phone,
    v_invite.role_title,
    coalesce((v_invite.preset->>'is_admin')::boolean, false),
    coalesce((v_invite.preset->>'is_music_master')::boolean, false)
  )
  returning id into v_member_id;

  insert into public.team_members (wedding_id, team_id, member_id)
  select v_invite.wedding_id, (elem)::uuid, v_member_id
  from jsonb_array_elements_text(coalesce(v_invite.preset->'teams', '[]'::jsonb)) as elem;

  insert into public.channel_members (wedding_id, channel_id, member_id)
  select v_invite.wedding_id, (elem)::uuid, v_member_id
  from jsonb_array_elements_text(coalesce(v_invite.preset->'channels', '[]'::jsonb)) as elem;

  update public.invites set accepted_member_id = v_member_id where id = v_invite.id;

  return query select v_member_id, v_invite.wedding_id;
end;
$$;

grant execute on function public.redeem_invite(text, text, text) to authenticated;

-- Admin revokes a pending invite (the Recent invites list).
create or replace function public.revoke_invite(p_invite_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_wedding_id uuid;
begin
  select wedding_id into v_wedding_id from public.invites where id = p_invite_id;

  if v_wedding_id is null or not public.is_admin_for(v_wedding_id) then
    raise exception 'not_authorized';
  end if;

  update public.invites set revoked_at = now() where id = p_invite_id;
end;
$$;

grant execute on function public.revoke_invite(uuid) to authenticated;
