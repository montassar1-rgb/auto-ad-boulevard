CREATE POLICY "Admins read professional logos" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'professional-logos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins upload professional logos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'professional-logos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete professional logos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'professional-logos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- Profiles are owner-only: the administrator reads one member's logo path through this scoped action.
CREATE FUNCTION public.admin_account_logo(_user_id uuid)
RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Accès réservé à l''administrateur' USING ERRCODE = '42501';
  END IF;
  RETURN COALESCE((SELECT p.logo_path FROM public.profiles p WHERE p.id = _user_id), '');
END;
$$;
REVOKE ALL ON FUNCTION public.admin_account_logo(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_account_logo(uuid) TO authenticated, service_role;

-- Sets or clears a professional's logo; returns the previous path so the old file can be removed.
CREATE FUNCTION public.admin_set_account_logo(_user_id uuid, _path text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _old text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Accès réservé à l''administrateur' USING ERRCODE = '42501';
  END IF;
  IF _path IS NULL OR (_path <> '' AND _path !~ ('^' || _user_id::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$')) THEN
    RAISE EXCEPTION 'Logo invalide' USING ERRCODE = '22023';
  END IF;
  SELECT p.logo_path INTO _old FROM public.profiles p
   WHERE p.id = _user_id AND p.account_type IN ('garage', 'service_pro') FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Compte professionnel introuvable' USING ERRCODE = 'P0002';
  END IF;
  UPDATE public.profiles SET logo_path = _path WHERE id = _user_id;
  RETURN _old;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_account_logo(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_account_logo(uuid, text) TO authenticated, service_role;