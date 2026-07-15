-- MythOS v1 — context-container data model
--
-- Scope: the bounded session container (Input=Canon, Output=Desire, sessions,
-- messages). The Character grid (W), weight-change log, and embeddings are
-- intentionally deferred to later migrations — build the container first (§10).
--
-- No RLS yet (single dev user). Add RLS when real auth lands.

-- profiles: one row per user. Real auth (auth.users) comes later.
create table if not exists profiles (
  id           uuid primary key default gen_random_uuid(),
  display_name text,
  created_at   timestamptz not null default now()
);

-- canon: INPUT material. Scale-tagged; optionally nested (arc ⊃ scene ⊃ frame).
create table if not exists canon (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  kind       text not null default 'event'
             check (kind in ('event','scene','memory','artifact','relationship','chapter')),
  scale      text not null check (scale in ('arc','scene','frame')),
  parent_id  uuid references canon(id) on delete set null,
  title      text,
  body       text not null,
  created_at timestamptz not null default now()
);

-- desires: OUTPUT orientation. direction = trajectory, relation = bond.
create table if not exists desires (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id) on delete cascade,
  type        text not null check (type in ('direction','relation')),
  label       text not null,
  description text,
  status      text not null default 'active' check (status in ('active','archived')),
  created_at  timestamptz not null default now()
);

-- canon_desires: durable association — which Canon belongs to which Desire.
-- Lets a session pre-load its Canon slice deterministically (no similarity guess).
create table if not exists canon_desires (
  canon_id  uuid not null references canon(id) on delete cascade,
  desire_id uuid not null references desires(id) on delete cascade,
  primary key (canon_id, desire_id)
);

-- sessions: the bounded context container.
create table if not exists sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  status     text not null default 'active' check (status in ('active','finalized')),
  title      text,
  summary    text,
  started_at timestamptz not null default now(),
  ended_at   timestamptz
);

-- session_desires: the active Dₛ for this session (a subset of D_space).
create table if not exists session_desires (
  session_id uuid not null references sessions(id) on delete cascade,
  desire_id  uuid not null references desires(id) on delete cascade,
  primary key (session_id, desire_id)
);

-- session_canon: explicit Canon membership (the pre-loaded Cₛ). This DEFINES the
-- container's canon — it is not a retrieval log.
create table if not exists session_canon (
  session_id uuid not null references sessions(id) on delete cascade,
  canon_id   uuid not null references canon(id) on delete cascade,
  primary key (session_id, canon_id)
);

-- messages: conversation turns within a session.
create table if not exists messages (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  role       text not null check (role in ('user','assistant','system')),
  content    text not null,
  created_at timestamptz not null default now()
);

-- lookups the session assembly will actually use
create index if not exists canon_user_scale_idx  on canon(user_id, scale);
create index if not exists messages_session_idx   on messages(session_id, created_at);
create index if not exists desires_user_idx        on desires(user_id, status);
create index if not exists canon_desires_desire_idx on canon_desires(desire_id);
