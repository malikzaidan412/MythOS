-- Add explicit MythOS arc scales and wipe prototype Arc/Scene data.
--
-- The test data used the old permissive nesting model. Scale 0 is now the
-- event arc layer, and scales 1-3 are larger parent/container layers.

truncate table scenes, arcs cascade;

alter table arcs
  add column if not exists scale integer not null default 0;

alter table arcs
  drop constraint if exists arcs_scale_check;

alter table arcs
  add constraint arcs_scale_check check (scale >= 0 and scale <= 3);

create index if not exists arcs_user_scale_idx on arcs(user_id, scale);
