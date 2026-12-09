-- Pitmaster V0.37 — Só para NOVAS instalações.
-- Já aplicado em produção no projeto Pitmaster em 09/12/2026.
-- Requer a infraestrutura de equipas e a função private.pm_is_teammate(uuid).
ALTER TABLE public.pitmaster_profiles ADD COLUMN IF NOT EXISTS avatar_path text;
ALTER TABLE public.pitmaster_profiles DROP CONSTRAINT IF EXISTS pm_profile_avatar_path;
ALTER TABLE public.pitmaster_profiles ADD CONSTRAINT pm_profile_avatar_path
  CHECK (avatar_path IS NULL OR avatar_path = id::text || '/avatar.webp');
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('pitmaster-pilot-avatars','pitmaster-pilot-avatars',false,1048576,array['image/webp'])
ON CONFLICT (id) DO UPDATE SET public=false,file_size_limit=1048576,allowed_mime_types=array['image/webp'];
CREATE OR REPLACE FUNCTION private.pm_avatar_owner(p_path text)
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = '' AS $$
BEGIN
 IF p_path ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/avatar[.]webp$' THEN
   RETURN split_part(p_path,'/',1)::uuid;
 END IF;
 RETURN null;
END; $$;
REVOKE ALL ON FUNCTION private.pm_avatar_owner(text) FROM public,anon;
GRANT EXECUTE ON FUNCTION private.pm_avatar_owner(text) TO authenticated;
CREATE POLICY "pitmaster avatar teammates read" ON storage.objects FOR SELECT TO authenticated
 USING (bucket_id='pitmaster-pilot-avatars' AND private.pm_is_teammate(private.pm_avatar_owner(name)));
CREATE POLICY "pitmaster avatar owner upload" ON storage.objects FOR INSERT TO authenticated
 WITH CHECK (bucket_id='pitmaster-pilot-avatars' AND private.pm_avatar_owner(name)=(SELECT auth.uid()));
CREATE POLICY "pitmaster avatar owner update" ON storage.objects FOR UPDATE TO authenticated
 USING (bucket_id='pitmaster-pilot-avatars' AND private.pm_avatar_owner(name)=(SELECT auth.uid()))
 WITH CHECK (bucket_id='pitmaster-pilot-avatars' AND private.pm_avatar_owner(name)=(SELECT auth.uid()));
CREATE POLICY "pitmaster avatar owner delete" ON storage.objects FOR DELETE TO authenticated
 USING (bucket_id='pitmaster-pilot-avatars' AND private.pm_avatar_owner(name)=(SELECT auth.uid()));
