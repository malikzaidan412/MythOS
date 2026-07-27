-- MythOS bare-bones Arc/Scene model.
--
-- This migration intentionally drops the previous prototype model. The current
-- product spine is Arc -> Canon/Narrative -> Scene.

drop table if exists messages cascade;
drop table if exists session_canon cascade;
drop table if exists session_desires cascade;
drop table if exists sessions cascade;
drop table if exists canon_desires cascade;
drop table if exists desires cascade;
drop table if exists canon cascade;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists arcs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  parent_arc_id uuid references arcs(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  description text,
  canon_mode text not null default 'empty' check (canon_mode in ('empty', 'arcs', 'scenes')),
  sort_order integer not null default 0,
  start_date text,
  end_date text,
  narrative text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists scenes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  arc_id uuid not null references arcs(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  body text,
  sort_order integer not null default 0,
  occurred_at text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists arcs_set_updated_at on arcs;
create trigger arcs_set_updated_at
before update on arcs
for each row execute function set_updated_at();

drop trigger if exists scenes_set_updated_at on scenes;
create trigger scenes_set_updated_at
before update on scenes
for each row execute function set_updated_at();

create index if not exists arcs_user_parent_sort_idx on arcs(user_id, parent_arc_id, sort_order);
create index if not exists arcs_parent_idx on arcs(parent_arc_id);
create index if not exists scenes_arc_sort_idx on scenes(arc_id, sort_order);
create index if not exists scenes_user_idx on scenes(user_id);

-- Dev bootstrap. Real auth and RLS come after the Arc/Scene shape is proven.
insert into profiles (id, display_name)
values ('00000000-0000-0000-0000-000000000001', 'Dev User')
on conflict (id) do nothing;

alter table profiles disable row level security;
alter table arcs disable row level security;
alter table scenes disable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated;
grant all privileges on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated;
alter default privileges in schema public
  grant all on sequences to service_role;
