-- Pitmaster V0.29: user profiles. Already applied to Pitmaster Supabase project.
-- Non-public profiles; access only to the owner's own row through RLS.
create table if not exists public.pitmaster_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.pitmaster_profiles enable row level security;
revoke all on public.pitmaster_profiles from public, anon, authenticated;
grant select,insert,update on public.pitmaster_profiles to authenticated;
create policy "profiles: read own" on public.pitmaster_profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: create own" on public.pitmaster_profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles: update own" on public.pitmaster_profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
