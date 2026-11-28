-- Sample wedding matching the clickable prototype: Alex & Sam,
-- Sat Jun 12 2027, The Orchard House. Every screen can be demoed against it.
-- Members are seeded without a user_id (no auth user bound yet); Phase 1's
-- invite flow links each one to a real auth.users row on signup.

do $$
declare
  v_wedding_id uuid;

  v_team_bridesmaids uuid;
  v_team_groomsmen uuid;
  v_team_catering uuid;

  v_channel_everyone uuid;
  v_channel_bridesmaids uuid;
  v_channel_groomsmen uuid;
  v_channel_shower uuid;
  v_channel_catering uuid;

  v_member_alex uuid;
  v_member_priya uuid;
  v_member_maya uuid;
  v_member_jonah uuid;
  v_member_rosa uuid;
  v_member_dan uuid;

  v_announcement_parking uuid;
  v_announcement_dresscode uuid;

  v_event_rehearsal uuid;
  v_event_hair uuid;
  v_event_suitup uuid;
  v_event_setup uuid;
  v_event_catering_arrives uuid;
  v_event_portraits uuid;

  v_venue_id uuid;
begin
  insert into weddings (name, couple_names, date, venue_name, timezone, theme_accent, theme_background, theme_palette_key)
  values ('Alex & Sam''s Wedding', 'Alex & Sam', '2027-06-12', 'The Orchard House', 'America/Denver', '#2F5D50', '#FAF8F5', 'sage_garden')
  returning id into v_wedding_id;

  insert into teams (wedding_id, name) values (v_wedding_id, 'Bridesmaids') returning id into v_team_bridesmaids;
  insert into teams (wedding_id, name) values (v_wedding_id, 'Groomsmen') returning id into v_team_groomsmen;
  insert into teams (wedding_id, name) values (v_wedding_id, 'Catering & setup') returning id into v_team_catering;

  -- Members (couple/planner are admins; Jonah is also the music master).
  insert into members (wedding_id, display_name, role_title, is_admin, is_music_master)
    values (v_wedding_id, 'Alex & Sam', 'The couple', true, false) returning id into v_member_alex;
  insert into members (wedding_id, display_name, role_title, is_admin, is_music_master)
    values (v_wedding_id, 'Priya Nair', 'Planner', true, false) returning id into v_member_priya;
  insert into members (wedding_id, display_name, role_title, is_admin, is_music_master)
    values (v_wedding_id, 'Maya Ortiz', 'Maid of Honor', false, false) returning id into v_member_maya;
  insert into members (wedding_id, display_name, role_title, is_admin, is_music_master)
    values (v_wedding_id, 'Jonah Reyes', 'Best man', false, true) returning id into v_member_jonah;
  insert into members (wedding_id, display_name, role_title, is_admin, is_music_master)
    values (v_wedding_id, 'Aunt Rosa', 'Family volunteer', false, false) returning id into v_member_rosa;
  insert into members (wedding_id, display_name, role_title, is_admin, is_music_master)
    values (v_wedding_id, 'Uncle Dan', 'Family volunteer', false, false) returning id into v_member_dan;

  -- Team memberships.
  insert into team_members (wedding_id, team_id, member_id) values
    (v_wedding_id, v_team_bridesmaids, v_member_maya),
    (v_wedding_id, v_team_groomsmen, v_member_jonah),
    (v_wedding_id, v_team_catering, v_member_rosa);

  -- Channels. "Everyone" is the automatic all-members channel.
  insert into channels (wedding_id, name, kind) values (v_wedding_id, 'Everyone', 'all') returning id into v_channel_everyone;
  insert into channels (wedding_id, name, kind) values (v_wedding_id, 'Bridesmaids', 'team') returning id into v_channel_bridesmaids;
  insert into channels (wedding_id, name, kind) values (v_wedding_id, 'Groomsmen', 'team') returning id into v_channel_groomsmen;
  insert into channels (wedding_id, name, kind) values (v_wedding_id, 'Shower planning', 'custom') returning id into v_channel_shower;
  insert into channels (wedding_id, name, kind) values (v_wedding_id, 'Catering & setup', 'team') returning id into v_channel_catering;

  insert into channel_members (wedding_id, channel_id, member_id) values
    (v_wedding_id, v_channel_everyone, v_member_alex),
    (v_wedding_id, v_channel_everyone, v_member_priya),
    (v_wedding_id, v_channel_everyone, v_member_maya),
    (v_wedding_id, v_channel_everyone, v_member_jonah),
    (v_wedding_id, v_channel_everyone, v_member_rosa),
    (v_wedding_id, v_channel_everyone, v_member_dan),
    (v_wedding_id, v_channel_bridesmaids, v_member_alex),
    (v_wedding_id, v_channel_bridesmaids, v_member_priya),
    (v_wedding_id, v_channel_bridesmaids, v_member_maya),
    (v_wedding_id, v_channel_groomsmen, v_member_alex),
    (v_wedding_id, v_channel_groomsmen, v_member_priya),
    (v_wedding_id, v_channel_groomsmen, v_member_jonah),
    (v_wedding_id, v_channel_shower, v_member_priya),
    (v_wedding_id, v_channel_shower, v_member_maya),
    (v_wedding_id, v_channel_catering, v_member_alex),
    (v_wedding_id, v_channel_catering, v_member_priya),
    (v_wedding_id, v_channel_catering, v_member_rosa);

  -- Messages (matching the Everyone thread in the prototype).
  insert into messages (wedding_id, channel_id, member_id, body, created_at) values
    (v_wedding_id, v_channel_everyone, v_member_priya, 'Welcome all. Pinned items live on Home, chat is for chatting.', now() - interval '3 days'),
    (v_wedding_id, v_channel_everyone, v_member_maya, 'So excited. Any dress code updates?', now() - interval '2 days'),
    (v_wedding_id, v_channel_everyone, v_member_alex, 'Garden formal. Details are pinned on Home.', now() - interval '2 days' + interval '1 hour'),
    (v_wedding_id, v_channel_everyone, v_member_dan, 'Happy to emcee. Send me the toast order.', now() - interval '1 day');

  -- Announcements.
  insert into announcements (wedding_id, title, body, author_id, pinned, notify, created_at)
    values (v_wedding_id, 'Parking & arrival', 'Park in the north lot. Shuttles run from 3:30 PM.', v_member_priya, true, true, now())
    returning id into v_announcement_parking;
  insert into announcement_teams (wedding_id, announcement_id, team_id) values
    (v_wedding_id, v_announcement_parking, v_team_bridesmaids),
    (v_wedding_id, v_announcement_parking, v_team_groomsmen),
    (v_wedding_id, v_announcement_parking, v_team_catering);

  insert into announcements (wedding_id, title, body, author_id, pinned, notify, created_at)
    values (v_wedding_id, 'Dress code: garden formal', 'Bring flats for the lawn. Rain plan moves everything to the main hall.', v_member_alex, true, false, now() - interval '8 days')
    returning id into v_announcement_dresscode;
  insert into announcement_teams (wedding_id, announcement_id, team_id) values
    (v_wedding_id, v_announcement_dresscode, v_team_bridesmaids),
    (v_wedding_id, v_announcement_dresscode, v_team_groomsmen),
    (v_wedding_id, v_announcement_dresscode, v_team_catering);

  -- Schedule.
  insert into events (wedding_id, day, start_time, title, place, lead_name, lead_member_id, visible_to_all)
    values (v_wedding_id, '2027-06-11', '18:30', 'Rehearsal dinner', 'Olive & Fig, Main St', 'Priya', v_member_priya, true)
    returning id into v_event_rehearsal;

  insert into events (wedding_id, day, start_time, title, place, lead_name, lead_member_id, visible_to_all)
    values (v_wedding_id, '2027-06-12', '08:30', 'Hair & makeup', 'Bridal suite', 'Maya', v_member_maya, false)
    returning id into v_event_hair;
  insert into event_teams (wedding_id, event_id, team_id) values (v_wedding_id, v_event_hair, v_team_bridesmaids);

  insert into events (wedding_id, day, start_time, title, place, lead_name, lead_member_id, visible_to_all)
    values (v_wedding_id, '2027-06-12', '10:30', 'Suit-up & breakfast', 'Groom''s suite', 'Jonah', v_member_jonah, false)
    returning id into v_event_suitup;
  insert into event_teams (wedding_id, event_id, team_id) values (v_wedding_id, v_event_suitup, v_team_groomsmen);

  insert into events (wedding_id, day, start_time, title, place, lead_name, lead_member_id, visible_to_all)
    values (v_wedding_id, '2027-06-12', '11:00', 'Venue setup', 'Garden terrace', 'Rosa', v_member_rosa, false)
    returning id into v_event_setup;
  insert into event_teams (wedding_id, event_id, team_id) values (v_wedding_id, v_event_setup, v_team_catering);

  insert into events (wedding_id, day, start_time, title, place, lead_name, lead_member_id, visible_to_all)
    values (v_wedding_id, '2027-06-12', '13:00', 'Catering arrives', 'Service entrance', 'Rosa', v_member_rosa, false)
    returning id into v_event_catering_arrives;
  insert into event_teams (wedding_id, event_id, team_id) values (v_wedding_id, v_event_catering_arrives, v_team_catering);

  insert into events (wedding_id, day, start_time, title, place, lead_name, visible_to_all)
    values (v_wedding_id, '2027-06-12', '15:00', 'Portraits', 'Orchard path', 'Photographer', true)
    returning id into v_event_portraits;

  -- Tasks.
  insert into tasks (wedding_id, title, due_date, assignee_id, done, done_at, created_by) values
    (v_wedding_id, 'Collect shower RSVPs', '2026-12-01', v_member_maya, true, now() - interval '2 days', v_member_priya),
    (v_wedding_id, 'Confirm suit pickup times', '2026-12-05', v_member_jonah, false, null, v_member_priya),
    (v_wedding_id, 'Send DJ the must-play list', '2026-12-10', v_member_jonah, false, null, v_member_priya),
    (v_wedding_id, 'Confirm menu quantities', '2026-12-12', v_member_rosa, false, null, v_member_priya),
    (v_wedding_id, 'Approve master schedule', '2026-12-03', v_member_alex, false, null, v_member_priya),
    (v_wedding_id, 'Run toast order with emcee', '2027-06-10', v_member_dan, false, null, v_member_priya),
    (v_wedding_id, 'Pick up the cake', '2027-06-11', v_member_rosa, false, null, v_member_priya);

  -- Songs.
  insert into songs (wedding_id, title, artist, suggested_by, status) values
    (v_wedding_id, 'September', 'Earth, Wind & Fire', v_member_jonah, 'must'),
    (v_wedding_id, 'Dancing Queen', 'ABBA', v_member_maya, 'must'),
    (v_wedding_id, 'Don''t Stop Believin''', 'Journey', v_member_dan, 'request'),
    (v_wedding_id, 'Mr. Brightside', 'The Killers', v_member_rosa, 'request'),
    (v_wedding_id, 'Shout', 'The Isley Brothers', v_member_maya, 'request'),
    (v_wedding_id, 'Cha Cha Slide', 'DJ Casper', v_member_jonah, 'dnp'),
    (v_wedding_id, 'Chicken Dance', 'Werner Thomas', v_member_jonah, 'dnp');

  -- Venue (floor plan rendering and AI redraw land in Phase 3; just the
  -- venue shell and a couple of pins so the Venue tab has something to show).
  insert into venues (wedding_id, name) values (v_wedding_id, 'The Orchard House') returning id into v_venue_id;
  insert into venue_pins (wedding_id, venue_id, number, x, y, name, note, lead_member_id) values
    (v_wedding_id, v_venue_id, 1, 25, 25, 'Ceremony lawn', 'Aisle runs east to west. Chairs set by 3:30 PM.', v_member_priya),
    (v_wedding_id, v_venue_id, 2, 75, 20, 'Terrace', 'Cocktail hour setup.', v_member_rosa),
    (v_wedding_id, v_venue_id, 3, 35, 65, 'Main hall', 'Rain plan location.', v_member_priya),
    (v_wedding_id, v_venue_id, 4, 80, 60, 'Kitchen', 'Caterer staging.', v_member_rosa),
    (v_wedding_id, v_venue_id, 5, 80, 80, 'Restrooms', null, null);
end $$;
