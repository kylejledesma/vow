-- Phase 1 security proof, with real auth.users fixtures for each role (the
-- follow-up promised by 00_rls_enabled's comment). Matches the build
-- prompt's explicit example: "a Groomsman cannot read a Bridesmaids-only
-- announcement or channel message, and ... only admins and music masters
-- can change a song's status" — proven here by calling the tables directly
-- as each role, the same way PostgREST would, never through the app's UI.
begin;
select plan(9);

-- Fixtures: a wedding with a couple/admin, a Bridesmaid, and a Groomsman.
insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-000000000003');

insert into weddings (id, name, couple_names, date, venue_name)
values ('00000000-0000-0000-0000-00000000000a', 'RLS Test Wedding', 'A & B', '2028-01-01', 'Test Venue');

insert into members (id, wedding_id, user_id, display_name, role_title, is_admin) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000001', 'Admin', 'Couple', true);
insert into members (id, wedding_id, user_id, display_name, role_title, is_admin, is_music_master) values
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000002', 'Bridesmaid User', 'Bridesmaid', false, false),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000003', 'Groomsman User', 'Groomsman', false, false);

insert into teams (id, wedding_id, name) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000a', 'Bridesmaids'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-00000000000a', 'Groomsmen');

insert into team_members (wedding_id, team_id, member_id) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a3');

-- A Bridesmaids-only channel, with only the Bridesmaid as a member.
insert into channels (id, wedding_id, name, kind) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', 'Bridesmaids', 'team');
insert into channel_members (wedding_id, channel_id, member_id) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a2');
insert into messages (id, wedding_id, channel_id, member_id, body) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a2', 'Fittings are booked for the 14th.');

-- A Bridesmaids-only announcement.
insert into announcements (id, wedding_id, title, body, author_id) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000000a', 'Fitting reminder', 'Bring your shoes.', '00000000-0000-0000-0000-0000000000a1');
insert into announcement_teams (wedding_id, announcement_id, team_id) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000b1');

-- A song, suggested (as a request) by the Bridesmaid.
insert into songs (id, wedding_id, title, suggested_by, status) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'September', '00000000-0000-0000-0000-0000000000a2', 'request');

set role authenticated;

-- As the Groomsman: cannot read the Bridesmaids-only channel's messages.
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000000003')::text, true);

select is(
  (select count(*) from messages where id = '00000000-0000-0000-0000-0000000000d1'),
  0::bigint,
  'Groomsman cannot read a Bridesmaids-only channel message'
);

select is(
  (select count(*) from channels where id = '00000000-0000-0000-0000-0000000000c1'),
  0::bigint,
  'Groomsman cannot read a Bridesmaids-only channel'
);

select is(
  (select count(*) from announcements where id = '00000000-0000-0000-0000-0000000000e1'),
  0::bigint,
  'Groomsman cannot read a Bridesmaids-only announcement'
);

-- Groomsman attempts to change the song's status; RLS's USING clause makes
-- the row invisible for UPDATE, so 0 rows are affected (not an error).
with attempt as (
  update songs set status = 'must' where id = '00000000-0000-0000-0000-0000000000f1' returning id
)
select is((select count(*) from attempt), 0::bigint, 'Groomsman cannot change a song''s status');

-- As the Bridesmaid: all of the above IS visible (RLS isn't blocking
-- everyone, just the wrong team).
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000000002')::text, true);

select is(
  (select count(*) from messages where id = '00000000-0000-0000-0000-0000000000d1'),
  1::bigint,
  'Bridesmaid can read her own channel message'
);

select is(
  (select count(*) from announcements where id = '00000000-0000-0000-0000-0000000000e1'),
  1::bigint,
  'Bridesmaid can read the announcement aimed at her team'
);

-- The Bridesmaid suggested the song but isn't admin/music master, so she
-- can't change its status either.
with attempt as (
  update songs set status = 'must' where id = '00000000-0000-0000-0000-0000000000f1' returning id
)
select is((select count(*) from attempt), 0::bigint, 'Suggesting a song does not grant status-change rights');

-- As the admin: can change the song's status.
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000000001')::text, true);

with attempt as (
  update songs set status = 'must' where id = '00000000-0000-0000-0000-0000000000f1' returning id
)
select is((select count(*) from attempt), 1::bigint, 'Admin can change a song''s status');

select is(
  (select status from songs where id = '00000000-0000-0000-0000-0000000000f1'),
  'must',
  'The status change actually took effect'
);

select * from finish();
rollback;
