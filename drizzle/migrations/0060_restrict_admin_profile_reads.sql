-- Admin account edits go through a narrowly scoped function instead of direct profile access.
CREATE FUNCTION public.admin_update_account(
  _user_id uuid,
  _display_name text,
  _phone text,
  _city text,
  _account_type text DEFAULT NULL,
  _country text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Accès réservé à l''administrateur' USING ERRCODE = '42501';
  END IF;
  -- Without an account type, the type and country are kept as they are.
  UPDATE public.profiles
     SET display_name = _display_name,
         phone = _phone,
         city = _city,
         account_type = COALESCE(_account_type, account_type),
         country = CASE WHEN _account_type IS NULL THEN country ELSE _country END
   WHERE id = _user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Compte introuvable' USING ERRCODE = 'P0002';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_update_account(uuid, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_account(uuid, text, text, text, text, text) TO authenticated, service_role;

-- The admin listing editor reproposes the seller's number; it reads that single value only.
CREATE FUNCTION public.admin_account_phone(_user_id uuid) RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Accès réservé à l''administrateur' USING ERRCODE = '42501';
  END IF;
  RETURN COALESCE((SELECT p.phone FROM public.profiles p WHERE p.id = _user_id), '');
END;
$$;
REVOKE ALL ON FUNCTION public.admin_account_phone(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_account_phone(uuid) TO authenticated, service_role;

-- These triggers snapshot the seller's name and type from the profile; they must still find it
-- when the administrator validates or edits someone else's ad.
ALTER FUNCTION public.set_listing_seller() SECURITY DEFINER;
ALTER FUNCTION public.set_service_listing_owner() SECURITY DEFINER;
REVOKE ALL ON FUNCTION public.set_listing_seller() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_service_listing_owner() FROM PUBLIC, anon, authenticated;

-- Profiles are readable and editable by their owner only.
ALTER POLICY "Users read own profile" ON public.profiles
  USING (id = (SELECT auth.uid()));
ALTER POLICY "Users update own profile" ON public.profiles
  USING (id = (SELECT auth.uid())
         AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())))
  WITH CHECK (id = (SELECT auth.uid())
         AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())));