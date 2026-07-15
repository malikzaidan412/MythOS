-- DEV ACCESS (chosen for velocity). Grant the API roles (anon = publishable key,
-- and authenticated) direct CRUD on the app tables so the app can use supabase-js
-- without writing an endpoint per operation. RLS stays OFF for now.
--
-- ⚠️ DEV-ONLY: with this + no RLS, anyone holding the publishable key (which ships
-- in the app bundle) can read/write these tables. Before real users, replace this
-- with Auth + Row Level Security and revoke these broad grants.

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated;
