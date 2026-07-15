-- DEV: the project has "automatic RLS" on, so new tables get Row Level Security
-- enabled with no policies → the publishable (anon) key is default-denied even
-- with grants. For the quick dev-access path, disable RLS on the app tables so
-- the app can use supabase-js directly.
--
-- ⚠️ DEV-ONLY: re-enable RLS with per-user policies before real users. The
-- service_role (Edge Functions) bypasses RLS either way, so this only affects
-- the direct-from-app access.

alter table profiles       disable row level security;
alter table canon          disable row level security;
alter table desires        disable row level security;
alter table canon_desires  disable row level security;
alter table sessions       disable row level security;
alter table session_desires disable row level security;
alter table session_canon  disable row level security;
alter table messages       disable row level security;
