-- V0.38. Já aplicado no projeto Pitmaster desta conversa: usar somente em bases novas.
CREATE TABLE IF NOT EXISTS public.pitmaster_tracks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 3 AND 90),
 layout_name text NOT NULL DEFAULT 'Principal' CHECK (char_length(btrim(layout_name)) BETWEEN 2 AND 70),
 location text NOT NULL DEFAULT '' CHECK (char_length(location)<=120),
 provider text NOT NULL DEFAULT 'manual' CHECK (provider IN ('apex','racefacer','manual')),
 source_url text NOT NULL DEFAULT '' CHECK (char_length(source_url)<=600 AND (source_url='' OR source_url ~* '^https://[^[:space:]]+$' OR source_url ~* '^wss://[^[:space:]]+$')),
 notes text NOT NULL DEFAULT '' CHECK (char_length(notes)<=500),
 created_by uuid NOT NULL REFERENCES auth.users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS pm_tracks_unique_name_layout ON public.pitmaster_tracks(lower(btrim(name)),lower(btrim(layout_name)));
ALTER TABLE public.pitmaster_tracks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pitmaster_tracks FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pitmaster_tracks TO authenticated;
CREATE POLICY "tracks readable by signed in members" ON public.pitmaster_tracks FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);
CREATE POLICY "tracks managed by pitmaster admins insert" ON public.pitmaster_tracks FOR INSERT TO authenticated WITH CHECK (created_by=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.pitmaster_admins a WHERE a.user_id=(SELECT auth.uid())));
CREATE POLICY "tracks managed by pitmaster admins update" ON public.pitmaster_tracks FOR UPDATE TO authenticated USING (EXISTS(SELECT 1 FROM public.pitmaster_admins a WHERE a.user_id=(SELECT auth.uid()))) WITH CHECK (EXISTS(SELECT 1 FROM public.pitmaster_admins a WHERE a.user_id=(SELECT auth.uid())));
CREATE POLICY "tracks managed by pitmaster admins delete" ON public.pitmaster_tracks FOR DELETE TO authenticated USING (EXISTS(SELECT 1 FROM public.pitmaster_admins a WHERE a.user_id=(SELECT auth.uid())));
ALTER TABLE public.pitmaster_profiles DROP CONSTRAINT IF EXISTS pm_profile_avatar_path;
ALTER TABLE public.pitmaster_profiles ADD CONSTRAINT pm_profile_avatar_path CHECK (avatar_path IS NULL OR avatar_path IN (id::text || '/avatar.webp',id::text || '/avatar.jpg'));
ALTER TABLE public.pitmaster_teams DROP CONSTRAINT IF EXISTS pitmaster_team_logo_path_check;
ALTER TABLE public.pitmaster_teams ADD CONSTRAINT pitmaster_team_logo_path_check CHECK (logo_path IS NULL OR logo_path IN (id::text || '/logo.webp',id::text || '/logo.png'));
UPDATE storage.buckets SET allowed_mime_types=ARRAY['image/webp','image/jpeg'] WHERE id='pitmaster-pilot-avatars';
UPDATE storage.buckets SET allowed_mime_types=ARRAY['image/webp','image/png'] WHERE id='pitmaster-team-logos';
CREATE OR REPLACE FUNCTION private.pm_avatar_owner(p_path text) RETURNS uuid LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = '' AS $$
BEGIN
 IF p_path ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/avatar[.](webp|jpg)$' THEN RETURN split_part(p_path,'/',1)::uuid; END IF;
 RETURN NULL;
END; $$;
CREATE OR REPLACE FUNCTION private.pm_logo_team(p_path text) RETURNS uuid LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = '' AS $$
BEGIN
 IF p_path ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/logo[.](webp|png)$' THEN RETURN split_part(p_path,'/',1)::uuid; END IF;
 RETURN NULL;
END; $$;
