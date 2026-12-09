-- V0.30 — Só o administrador verificado tem privilégios de convite.
create table if not exists public.pitmaster_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table public.pitmaster_admins enable row level security;
revoke all on public.pitmaster_admins from public, anon, authenticated;
grant select on public.pitmaster_admins to authenticated;
create policy "Admins can read their own role" on public.pitmaster_admins for select to authenticated using (user_id=(select auth.uid()));
-- A promoção inicial já foi aplicada no projeto ligado. Não atribuir admin por email no cliente.
-- Confirma a identidade da conta antes de qualquer inserção manual futura.
