-- Pitmaster V0.31: acrescenta nomes e usernames aos perfis já existentes.
-- Executado no projeto do utilizador. Não voltar a executar num projeto já migrado sem revisão.
alter table public.pitmaster_profiles
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists pilot_username text;

alter table public.pitmaster_profiles
  add constraint pitmaster_first_name_length check (first_name is null or char_length(btrim(first_name)) between 1 and 40),
  add constraint pitmaster_last_name_length check (last_name is null or char_length(btrim(last_name)) between 1 and 60),
  add constraint pitmaster_names_together check ((first_name is null and last_name is null) or (first_name is not null and last_name is not null));

create unique index if not exists pitmaster_profiles_username_unique
  on public.pitmaster_profiles(pilot_username) where pilot_username is not null;

create or replace function public.pitmaster_assign_username()
returns trigger language plpgsql security invoker set search_path = pg_catalog, public as $$
declare
  f text;
  l text;
  base text;
  candidate text;
  suffix integer := 2;
begin
  if new.first_name is null or new.last_name is null then
    new.pilot_username := null;
    return new;
  end if;
  f := regexp_replace(translate(upper(btrim(new.first_name)),
     'ÁÀÂÃÄÅÇÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÝŸ',
     'AAAAAACEEEEIIIIOOOOOUUUUYY'), '[^A-Z0-9]', '', 'g');
  l := regexp_replace(translate(upper(btrim(new.last_name)),
     'ÁÀÂÃÄÅÇÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÝŸ',
     'AAAAAACEEEEIIIIOOOOOUUUUYY'), '[^A-Z0-9]', '', 'g');
  if f = '' or l = '' then raise exception 'Nome ou apelido inválido para username'; end if;
  base := left(f,1) || '.' || left(l, 28);
  candidate := base;
  while exists (select 1 from public.pitmaster_profiles p
                  where p.pilot_username = candidate and p.id <> new.id) loop
    candidate := base || suffix::text;
    suffix := suffix + 1;
    if suffix > 999 then raise exception 'Não foi possível gerar username único'; end if;
  end loop;
  new.pilot_username := candidate;
  new.display_name := btrim(new.first_name) || ' ' || btrim(new.last_name);
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.pitmaster_assign_username() from public, anon, authenticated;
drop trigger if exists pitmaster_assign_username_trigger on public.pitmaster_profiles;
create trigger pitmaster_assign_username_trigger before insert or update of first_name,last_name,display_name
on public.pitmaster_profiles for each row execute function public.pitmaster_assign_username();
