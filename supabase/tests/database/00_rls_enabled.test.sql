-- Phase 0 smoke test: every table in the permission-sensitive schema has
-- row-level security turned on. Behavioral proofs (e.g. "a Groomsman cannot
-- read a Bridesmaids-only announcement") land in Phase 1 alongside real
-- auth.users fixtures for each role, per the build prompt's Phase 1 gate.
begin;
select plan(18);

select ok(
  (select relrowsecurity from pg_class where relname = t and relnamespace = 'public'::regnamespace),
  t || ' has row-level security enabled'
)
from unnest(array[
  'weddings', 'members', 'teams', 'team_members', 'channels', 'channel_members',
  'messages', 'announcements', 'announcement_teams', 'events', 'event_teams',
  'event_members', 'tasks', 'songs', 'venues', 'venue_pins', 'invites',
  'push_subscriptions'
]) as t;

select * from finish();
rollback;
