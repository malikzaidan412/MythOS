-- Dev seed. Runs on `supabase db reset`. Single fixed dev user so the app can
-- reference a stable user_id in v1 (before real auth exists).

insert into profiles (id, display_name)
values ('00000000-0000-0000-0000-000000000001', 'Dev User')
on conflict (id) do nothing;
