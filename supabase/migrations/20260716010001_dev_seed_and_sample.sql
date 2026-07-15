-- Dev bootstrap + a sample container to talk to.
-- All rows use fixed UUIDs so they're easy to reference in tests. Safe to delete
-- later; this is demo/dev data, not part of the real schema.

-- dev user (matches supabase/seed.sql)
insert into profiles (id, display_name)
values ('00000000-0000-0000-0000-000000000001', 'Dev User')
on conflict (id) do nothing;

-- a Desire: the MythOS trajectory (direction-type)
insert into desires (id, user_id, type, label, description)
values (
  '00000000-0000-0000-0000-000000000d01',
  '00000000-0000-0000-0000-000000000001',
  'direction',
  'MythOS',
  'Build MythOS: an app that transforms a user''s life-state over time through bounded companion sessions.'
) on conflict (id) do nothing;

-- two Canon entries at different scales
insert into canon (id, user_id, kind, scale, title, body) values
(
  '00000000-0000-0000-0000-000000000c01',
  '00000000-0000-0000-0000-000000000001',
  'chapter', 'arc',
  'MythOS vision',
  'MythOS models the psyche as an input->processing->output function and helps a user move their Character weights from their current state toward full integration, one bounded session at a time.'
),
(
  '00000000-0000-0000-0000-000000000c02',
  '00000000-0000-0000-0000-000000000001',
  'event', 'scene',
  'Phase 1 shipped',
  'Got the Phase 1 flow working end-to-end on the iPhone: the app calls a Supabase Edge Function, which calls OpenAI, and the reply shows up on screen. Proven on-device outside Expo Go.'
) on conflict (id) do nothing;

-- tag both Canon entries to the MythOS desire (durable association)
insert into canon_desires (canon_id, desire_id) values
('00000000-0000-0000-0000-000000000c01', '00000000-0000-0000-0000-000000000d01'),
('00000000-0000-0000-0000-000000000c02', '00000000-0000-0000-0000-000000000d01')
on conflict do nothing;

-- a sample session, bound to that desire and both Canon entries
insert into sessions (id, user_id, title)
values (
  '00000000-0000-0000-0000-0000000005e1',
  '00000000-0000-0000-0000-000000000001',
  'MythOS working session'
) on conflict (id) do nothing;

insert into session_desires (session_id, desire_id)
values ('00000000-0000-0000-0000-0000000005e1', '00000000-0000-0000-0000-000000000d01')
on conflict do nothing;

insert into session_canon (session_id, canon_id) values
('00000000-0000-0000-0000-0000000005e1', '00000000-0000-0000-0000-000000000c01'),
('00000000-0000-0000-0000-0000000005e1', '00000000-0000-0000-0000-000000000c02')
on conflict do nothing;
