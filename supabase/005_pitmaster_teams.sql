-- PITMASTER V0.32 - Cloud teams and shared race documents.
-- Applied to the active Supabase Pitmaster project. Included in the ZIP for version history.
-- Existing local race data is not deleted or migrated automatically.

create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

create table if not exists public.pitmaster_teams(
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(btrim(name)) between 3 and 80),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists public.pitmaster_team_members(
 team_id uuid not null references public.pitmaster_teams(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('owner','manager','pilot','viewer')),
 joined_at timestamptz not null default now(),
 primary key(team_id,user_id)
);
create table if not exists public.pitmaster_team_races(
 id text primary key check (char_length(id) between 8 and 100 and id ~ '^[A-Za-z0-9_-]+$'),
 team_id uuid not null references public.pitmaster_teams(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 meta jsonb not null default '{}'::jsonb,
 snapshot jsonb not null default '{}'::jsonb,
 version bigint not null default 0 check (version >= 0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint pm_race_data_limit check (octet_length(meta::text)<12000 and octet_length(snapshot::text)<600000)
);
create index if not exists pm_members_user_idx on public.pitmaster_team_members(user_id,team_id);
create index if not exists pm_races_team_idx on public.pitmaster_team_races(team_id,updated_at desc);

create or replace function private.pm_is_team_member(p_team_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and exists(
 select 1 from public.pitmaster_team_members m where m.team_id=p_team_id and m.user_id=(select auth.uid()));
$$;
create or replace function private.pm_can_manage_team(p_team_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and exists(
 select 1 from public.pitmaster_team_members m where m.team_id=p_team_id and m.user_id=(select auth.uid()) and m.role in ('owner','manager'));
$$;
create or replace function private.pm_is_teammate(p_user_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid())=p_user_id or ((select auth.uid()) is not null and exists(
 select 1 from public.pitmaster_team_members a join public.pitmaster_team_members b on b.team_id=a.team_id
 where a.user_id=(select auth.uid()) and b.user_id=p_user_id));
$$;
revoke all on function private.pm_is_team_member(uuid),private.pm_can_manage_team(uuid),private.pm_is_teammate(uuid) from public,anon;
grant execute on function private.pm_is_team_member(uuid),private.pm_can_manage_team(uuid),private.pm_is_teammate(uuid) to authenticated;

create or replace function private.pm_create_owner_member()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.pitmaster_team_members(team_id,user_id,role) values(new.id,new.created_by,'owner');
 return new;
end; $$;
revoke all on function private.pm_create_owner_member() from public,anon,authenticated;
drop trigger if exists pm_team_created on public.pitmaster_teams;
create trigger pm_team_created after insert on public.pitmaster_teams for each row execute function private.pm_create_owner_member();

alter table public.pitmaster_teams enable row level security;
alter table public.pitmaster_team_members enable row level security;
alter table public.pitmaster_team_races enable row level security;

drop policy if exists pm_team_read on public.pitmaster_teams;
create policy pm_team_read on public.pitmaster_teams for select to authenticated
 using (private.pm_is_team_member(id) or created_by=(select auth.uid()));
drop policy if exists pm_team_create on public.pitmaster_teams;
create policy pm_team_create on public.pitmaster_teams for insert to authenticated
 with check (created_by=(select auth.uid()));
drop policy if exists pm_team_update on public.pitmaster_teams;
create policy pm_team_update on public.pitmaster_teams for update to authenticated
 using (private.pm_can_manage_team(id)) with check (private.pm_can_manage_team(id));
drop policy if exists pm_member_read on public.pitmaster_team_members;
create policy pm_member_read on public.pitmaster_team_members for select to authenticated using (private.pm_is_team_member(team_id));
drop policy if exists pm_race_read on public.pitmaster_team_races;
create policy pm_race_read on public.pitmaster_team_races for select to authenticated using (private.pm_is_team_member(team_id));
drop policy if exists pm_race_create on public.pitmaster_team_races;
create policy pm_race_create on public.pitmaster_team_races for insert to authenticated
 with check (created_by=(select auth.uid()) and private.pm_can_manage_team(team_id));
drop policy if exists pm_race_edit on public.pitmaster_team_races;
create policy pm_race_edit on public.pitmaster_team_races for update to authenticated
 using (private.pm_can_manage_team(team_id)) with check (private.pm_can_manage_team(team_id));
drop policy if exists pm_race_remove on public.pitmaster_team_races;
create policy pm_race_remove on public.pitmaster_team_races for delete to authenticated using (private.pm_can_manage_team(team_id));
drop policy if exists pm_profile_teammate_read on public.pitmaster_profiles;
create policy pm_profile_teammate_read on public.pitmaster_profiles for select to authenticated using (private.pm_is_teammate(id));

create or replace function public.pitmaster_add_team_member(p_team_id uuid,p_email text,p_role text default 'pilot')
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if (select auth.uid()) is null or not private.pm_can_manage_team(p_team_id) then raise exception 'Sem permissão para adicionar membros'; end if;
 if p_role not in ('manager','pilot','viewer') then raise exception 'Papel inválido'; end if;
 if p_email is null or char_length(p_email)>254 then raise exception 'Email inválido'; end if;
 select id into v_id from auth.users where lower(email)=lower(btrim(p_email)) and email_confirmed_at is not null limit 1;
 if v_id is null then raise exception 'Esta pessoa ainda não tem conta Pitmaster. Convida-a primeiro como utilizador.'; end if;
 insert into public.pitmaster_team_members(team_id,user_id,role) values(p_team_id,v_id,p_role) on conflict(team_id,user_id) do nothing;
 return jsonb_build_object('ok',true);
end; $$;
revoke all on function public.pitmaster_add_team_member(uuid,text,text) from public,anon;
grant execute on function public.pitmaster_add_team_member(uuid,text,text) to authenticated;

revoke all on public.pitmaster_teams,public.pitmaster_team_members,public.pitmaster_team_races from public,anon,authenticated;
grant select,insert,update on public.pitmaster_teams to authenticated;
grant select on public.pitmaster_team_members to authenticated;
grant select,insert,update,delete on public.pitmaster_team_races to authenticated;
