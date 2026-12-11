-- Pitmaster V0.45: team-level aliases, safely managed roles, audit trail.
-- Idempotent schema additions; apply on the existing authenticated project.
ALTER TABLE public.pitmaster_team_members ADD COLUMN IF NOT EXISTS nickname text NOT NULL DEFAULT '';
ALTER TABLE public.pitmaster_teams ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
ALTER TABLE public.pitmaster_teams ADD COLUMN IF NOT EXISTS short_name text NOT NULL DEFAULT '';
ALTER TABLE public.pitmaster_teams ADD COLUMN IF NOT EXISTS primary_color text NOT NULL DEFAULT '#f7a16e';
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='pitmaster_team_nickname_length') THEN
  ALTER TABLE public.pitmaster_team_members ADD CONSTRAINT pitmaster_team_nickname_length CHECK (char_length(nickname)<=40);
 END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='pitmaster_team_identity_length') THEN
  ALTER TABLE public.pitmaster_teams ADD CONSTRAINT pitmaster_team_identity_length CHECK (
   char_length(name) BETWEEN 3 AND 80 AND char_length(description)<=300 AND
   char_length(short_name)<=12 AND primary_color ~ '^#[0-9A-Fa-f]{6}$');
 END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS pm_one_team_owner ON public.pitmaster_team_members(team_id) WHERE role='owner';
CREATE TABLE IF NOT EXISTS public.pitmaster_team_audit(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 team_id uuid NOT NULL REFERENCES public.pitmaster_teams(id) ON DELETE CASCADE,
 actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 target_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 action text NOT NULL CHECK(action IN ('member_added','member_removed','role_changed','nickname_changed','owner_transferred','identity_changed')),
 details jsonb NOT NULL DEFAULT '{}'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pm_team_audit_recent ON public.pitmaster_team_audit(team_id,created_at DESC);
ALTER TABLE public.pitmaster_team_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pitmaster_team_audit FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.pitmaster_team_audit TO authenticated;
DROP POLICY IF EXISTS pm_team_audit_managers ON public.pitmaster_team_audit;
CREATE POLICY pm_team_audit_managers ON public.pitmaster_team_audit FOR SELECT TO authenticated
 USING (private.pm_can_manage_team(team_id));

-- All mutations are gated inside server-side checks (not user metadata).
CREATE OR REPLACE FUNCTION public.pitmaster_manage_member(
 p_team_id uuid,p_user_id uuid,p_role text DEFAULT NULL,p_nickname text DEFAULT NULL,p_remove boolean DEFAULT false
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor uuid := (select auth.uid()); actor_role text; target_role text; clean_nickname text; new_role text;
BEGIN
 IF actor IS NULL THEN RAISE EXCEPTION 'Sessão necessária'; END IF;
 SELECT role INTO actor_role FROM public.pitmaster_team_members WHERE team_id=p_team_id AND user_id=actor;
 IF actor_role IS NULL THEN RAISE EXCEPTION 'Sem acesso à equipa'; END IF;
 PERFORM 1 FROM public.pitmaster_teams WHERE id=p_team_id FOR UPDATE;
 SELECT role INTO target_role FROM public.pitmaster_team_members WHERE team_id=p_team_id AND user_id=p_user_id FOR UPDATE;
 IF target_role IS NULL THEN RAISE EXCEPTION 'Membro não encontrado'; END IF;
 IF p_remove THEN
  IF target_role='owner' THEN RAISE EXCEPTION 'Transfere a responsabilidade antes de remover o responsável'; END IF;
  IF actor<>p_user_id AND (actor_role NOT IN ('owner','manager') OR (actor_role='manager' AND target_role='manager')) THEN
   RAISE EXCEPTION 'Sem permissão para remover este membro';
  END IF;
  DELETE FROM public.pitmaster_team_members WHERE team_id=p_team_id AND user_id=p_user_id;
  INSERT INTO public.pitmaster_team_audit(team_id,actor_id,target_user_id,action,details)
   VALUES(p_team_id,actor,p_user_id,'member_removed',jsonb_build_object('previous_role',target_role));
  RETURN jsonb_build_object('ok',true,'action','removed');
 END IF;
 IF p_role IS NOT NULL THEN
  new_role:=btrim(p_role);
  IF new_role NOT IN ('manager','pilot','viewer') THEN RAISE EXCEPTION 'Cargo inválido'; END IF;
  IF actor_role NOT IN ('owner','manager') OR target_role='owner' OR (actor_role='manager' AND (target_role='manager' OR new_role='manager')) THEN
   RAISE EXCEPTION 'Sem permissão para alterar este cargo';
  END IF;
  IF target_role IS DISTINCT FROM new_role THEN
   UPDATE public.pitmaster_team_members SET role=new_role WHERE team_id=p_team_id AND user_id=p_user_id;
   INSERT INTO public.pitmaster_team_audit(team_id,actor_id,target_user_id,action,details)
    VALUES(p_team_id,actor,p_user_id,'role_changed',jsonb_build_object('from',target_role,'to',new_role));
  END IF;
 END IF;
 IF p_nickname IS NOT NULL THEN
  IF actor<>p_user_id AND actor_role NOT IN ('owner','manager') THEN RAISE EXCEPTION 'Sem permissão para editar alcunhas'; END IF;
  clean_nickname:=btrim(regexp_replace(p_nickname,'\s+',' ','g'));
  IF char_length(clean_nickname)>40 OR clean_nickname ~ '[[:cntrl:]<>]' THEN RAISE EXCEPTION 'Alcunha inválida (máximo 40 caracteres)'; END IF;
  IF (SELECT nickname FROM public.pitmaster_team_members WHERE team_id=p_team_id AND user_id=p_user_id) IS DISTINCT FROM clean_nickname THEN
   UPDATE public.pitmaster_team_members SET nickname=clean_nickname WHERE team_id=p_team_id AND user_id=p_user_id;
   INSERT INTO public.pitmaster_team_audit(team_id,actor_id,target_user_id,action,details)
    VALUES(p_team_id,actor,p_user_id,'nickname_changed',jsonb_build_object('nickname',clean_nickname));
  END IF;
 END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.pitmaster_manage_member(uuid,uuid,text,text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.pitmaster_manage_member(uuid,uuid,text,text,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.pitmaster_transfer_owner(p_team_id uuid,p_new_owner uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor uuid:=(select auth.uid()); prior_role text;
BEGIN
 IF actor IS NULL THEN RAISE EXCEPTION 'Sessão necessária'; END IF;
 PERFORM 1 FROM public.pitmaster_teams WHERE id=p_team_id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.pitmaster_team_members WHERE team_id=p_team_id AND user_id=actor AND role='owner') THEN
  RAISE EXCEPTION 'Só o responsável pode transferir a equipa';
 END IF;
 IF actor=p_new_owner THEN RAISE EXCEPTION 'Seleciona outro membro'; END IF;
 SELECT role INTO prior_role FROM public.pitmaster_team_members WHERE team_id=p_team_id AND user_id=p_new_owner FOR UPDATE;
 IF prior_role IS NULL THEN RAISE EXCEPTION 'O novo responsável tem de pertencer à equipa'; END IF;
 UPDATE public.pitmaster_team_members SET role='manager' WHERE team_id=p_team_id AND user_id=actor;
 UPDATE public.pitmaster_team_members SET role='owner' WHERE team_id=p_team_id AND user_id=p_new_owner;
 INSERT INTO public.pitmaster_team_audit(team_id,actor_id,target_user_id,action,details)
 VALUES(p_team_id,actor,p_new_owner,'owner_transferred',jsonb_build_object('former_owner',actor,'previous_role',prior_role));
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.pitmaster_transfer_owner(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.pitmaster_transfer_owner(uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.pitmaster_update_team_identity(
 p_team_id uuid,p_name text,p_description text,p_short_name text,p_color text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor uuid := (select auth.uid()); clean_name text; clean_desc text; clean_short text; clean_color text;
BEGIN
 IF actor IS NULL OR NOT EXISTS(SELECT 1 FROM public.pitmaster_team_members WHERE team_id=p_team_id AND user_id=actor AND role IN ('owner','manager')) THEN
  RAISE EXCEPTION 'Sem permissão para editar esta equipa';
 END IF;
 clean_name:=btrim(regexp_replace(coalesce(p_name,''),'\s+',' ','g'));
 clean_desc:=btrim(coalesce(p_description,''));clean_short:=upper(btrim(coalesce(p_short_name,'')));
 clean_color:=coalesce(p_color,'');
 IF char_length(clean_name) NOT BETWEEN 3 AND 80 OR char_length(clean_desc)>300 OR char_length(clean_short)>12 OR
 clean_name ~ '[[:cntrl:]<>]' OR clean_desc ~ '[[:cntrl:]<>]' OR clean_short ~ '[^A-Z0-9_-]' OR clean_color !~ '^#[0-9A-Fa-f]{6}$' THEN
   RAISE EXCEPTION 'Identidade inválida: confirma nome, descrição, sigla e cor';
 END IF;
 UPDATE public.pitmaster_teams SET name=clean_name,description=clean_desc,short_name=clean_short,primary_color=clean_color WHERE id=p_team_id;
 INSERT INTO public.pitmaster_team_audit(team_id,actor_id,action,details)
 VALUES(p_team_id,actor,'identity_changed',jsonb_build_object('name',clean_name,'short_name',clean_short));
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.pitmaster_update_team_identity(uuid,text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.pitmaster_update_team_identity(uuid,text,text,text,text) TO authenticated;

-- Keep add-member permissions aligned: only the owner can grant manager.
CREATE OR REPLACE FUNCTION public.pitmaster_add_team_member(p_team_id uuid,p_email text,p_role text DEFAULT 'pilot')
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor uuid := (select auth.uid()); actor_role text; new_id uuid;
BEGIN
 IF actor IS NULL THEN RAISE EXCEPTION 'Sem permissão para adicionar membros'; END IF;
 SELECT role INTO actor_role FROM public.pitmaster_team_members WHERE team_id=p_team_id AND user_id=actor;
 IF actor_role NOT IN ('owner','manager') THEN RAISE EXCEPTION 'Sem permissão para adicionar membros'; END IF;
 IF p_role NOT IN ('manager','pilot','viewer') OR (p_role='manager' AND actor_role<>'owner') THEN RAISE EXCEPTION 'Cargo não autorizado'; END IF;
 IF p_email IS NULL OR char_length(p_email)>254 THEN RAISE EXCEPTION 'Email inválido'; END IF;
 SELECT id INTO new_id FROM auth.users WHERE lower(email)=lower(btrim(p_email)) AND email_confirmed_at IS NOT NULL LIMIT 1;
 IF new_id IS NULL THEN RAISE EXCEPTION 'Esta pessoa ainda não tem conta Pitmaster confirmada. Convida-a primeiro como utilizador.'; END IF;
 INSERT INTO public.pitmaster_team_members(team_id,user_id,role) VALUES(p_team_id,new_id,p_role) ON CONFLICT (team_id,user_id) DO NOTHING;
 IF FOUND THEN
 INSERT INTO public.pitmaster_team_audit(team_id,actor_id,target_user_id,action,details)
 VALUES(p_team_id,actor,new_id,'member_added',jsonb_build_object('role',p_role));
 END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.pitmaster_add_team_member(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.pitmaster_add_team_member(uuid,text,text) TO authenticated;

-- Evitar que um antigo fundador removido mantenha leitura permanente.
-- A tolerância de 2 minutos ao criador é necessária ao INSERT...RETURNING
-- com RLS, pois o trigger que adiciona o owner só corre no final do INSERT.
DROP POLICY IF EXISTS pm_team_read ON public.pitmaster_teams;
CREATE POLICY pm_team_read ON public.pitmaster_teams
 FOR SELECT TO authenticated USING (
  private.pm_is_team_member(id) OR
  (created_by=(select auth.uid()) AND created_at >= now() - interval '2 minutes')
 );
