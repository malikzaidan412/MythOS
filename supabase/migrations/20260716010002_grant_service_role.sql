-- "Automatically expose new tables" is OFF for this project (intentional — app
-- tables stay off the public anon Data API). But the Edge Functions authenticate
-- as the service_role, which therefore also needs explicit privileges.
--
-- Grant the backend (service_role) full access to the app tables, and make that
-- the default for future tables. anon / authenticated remain ungranted until we
-- add real auth + RLS — so the only way to reach these tables stays through the
-- Edge Functions.

grant usage on schema public to service_role;
grant all privileges on all tables    in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

alter default privileges in schema public grant all on tables    to service_role;
alter default privileges in schema public grant all on sequences to service_role;
