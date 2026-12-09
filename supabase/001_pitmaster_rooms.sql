-- Executar no SQL Editor de um projeto Supabase. Nunca usar service_role no frontend.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.pitmaster_rooms (
  id uuid primary key default gen_random_uuid(),
  race_label text not null,
  owner_id uuid not null references auth.users(id),
  secret_hash bytea not null,
  created_at timestamptz not null default now()
);
create table if not exists public.pitmaster_room_members (
  room_id uuid not null references public.pitmaster_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner','editor')),
  primary key(room_id,user_id)
);
create table if not exists public.pitmaster_room_states (
  room_id uuid not null references public.pitmaster_rooms(id) on delete cascade,
  session_id text not null check (length(session_id) between 1 and 100),
  version bigint not null default 0,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key(room_id,session_id)
);
create table if not exists public.pitmaster_room_operations (
  room_id uuid not null references public.pitmaster_rooms(id) on delete cascade,
  operation_id uuid not null,
  session_id text not null,
  result_version bigint not null,
  author_id uuid not null references auth.users(id),
  at timestamptz not null default now(),
  primary key(room_id,operation_id)
);

alter table public.pitmaster_rooms enable row level security;
alter table public.pitmaster_room_members enable row level security;
alter table public.pitmaster_room_states enable row level security;
alter table public.pitmaster_room_operations enable row level security;

create or replace function public.is_pitmaster_room_member(p_room_id uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select auth.uid() is not null and exists(
    select 1 from public.pitmaster_room_members m where m.room_id=p_room_id and m.user_id=auth.uid()
  );
$$;
revoke all on function public.is_pitmaster_room_member(uuid) from public;
grant execute on function public.is_pitmaster_room_member(uuid) to authenticated;

create policy "member sees room" on public.pitmaster_rooms for select to authenticated
  using (public.is_pitmaster_room_member(id));
create policy "member sees membership" on public.pitmaster_room_members for select to authenticated
  using (public.is_pitmaster_room_member(room_id));
create policy "member sees session" on public.pitmaster_room_states for select to authenticated
  using (public.is_pitmaster_room_member(room_id));

create or replace function public.create_pitmaster_room(p_race_label text,p_secret text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Autenticação necessária'; end if;
  if length(p_secret)<>64 or p_secret !~ '^[0-9a-f]{64}$' then raise exception 'Código inválido'; end if;
  insert into public.pitmaster_rooms(race_label,owner_id,secret_hash)
    values(left(coalesce(p_race_label,'Nova prova'),100),auth.uid(),extensions.digest(p_secret,'sha256')) returning id into v_id;
  insert into public.pitmaster_room_members(room_id,user_id,role) values(v_id,auth.uid(),'owner');
  return v_id;
end; $$;

create or replace function public.join_pitmaster_room(p_room_id uuid,p_secret text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Autenticação necessária'; end if;
  if length(p_secret)<>64 or not exists(
    select 1 from public.pitmaster_rooms where id=p_room_id
      and secret_hash=extensions.digest(p_secret,'sha256')) then
    raise exception 'Convite inválido';
  end if;
  insert into public.pitmaster_room_members(room_id,user_id,role)
    values(p_room_id,auth.uid(),'editor') on conflict(room_id,user_id) do nothing;
end; $$;

create or replace function public.save_pitmaster_room_state(
  p_room_id uuid,p_session_id text,p_expected_version bigint,p_operation_id uuid,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_version bigint;v_payload jsonb;
begin
  if not public.is_pitmaster_room_member(p_room_id) then raise exception 'Sem acesso à sala';end if;
  if length(p_session_id) not between 1 and 100 or p_expected_version<0 or p_payload is null
     or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>100000 then
    raise exception 'Dados de sincronização inválidos';
  end if;
  perform 1 from public.pitmaster_rooms where id=p_room_id for update;
  if exists(select 1 from public.pitmaster_room_operations where room_id=p_room_id and operation_id=p_operation_id) then
    select version,payload into v_version,v_payload from public.pitmaster_room_states where room_id=p_room_id and session_id=p_session_id;
    return jsonb_build_object('status','duplicate','version',coalesce(v_version,0),'payload',coalesce(v_payload,'{}'::jsonb));
  end if;
  select version,payload into v_version,v_payload from public.pitmaster_room_states where room_id=p_room_id and session_id=p_session_id;
  if coalesce(v_version,0)<>p_expected_version then
    return jsonb_build_object('status','conflict','version',coalesce(v_version,0),'payload',v_payload);
  end if;
  insert into public.pitmaster_room_states(room_id,session_id,version,payload)
    values(p_room_id,p_session_id,p_expected_version+1,p_payload)
    on conflict(room_id,session_id) do update set version=excluded.version,payload=excluded.payload,updated_at=now();
  insert into public.pitmaster_room_operations(room_id,operation_id,session_id,result_version,author_id)
    values(p_room_id,p_operation_id,p_session_id,p_expected_version+1,auth.uid());
  return jsonb_build_object('status','ok','version',p_expected_version+1);
end; $$;

revoke all on public.pitmaster_rooms,public.pitmaster_room_members,public.pitmaster_room_states,public.pitmaster_room_operations from anon,authenticated;
grant select on public.pitmaster_rooms,public.pitmaster_room_members,public.pitmaster_room_states to authenticated;
revoke all on function public.create_pitmaster_room(text,text),public.join_pitmaster_room(uuid,text),
  public.save_pitmaster_room_state(uuid,text,bigint,uuid,jsonb) from public;
grant execute on function public.create_pitmaster_room(text,text),public.join_pitmaster_room(uuid,text),
  public.save_pitmaster_room_state(uuid,text,bigint,uuid,jsonb) to authenticated;
