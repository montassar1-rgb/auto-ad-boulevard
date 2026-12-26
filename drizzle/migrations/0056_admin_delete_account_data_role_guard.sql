CREATE OR REPLACE FUNCTION public.admin_delete_account_data(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Read the role table directly: has_role is false for a suspended administrator.
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin') THEN
    RAISE EXCEPTION 'Un compte administrateur ne peut pas être supprimé' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.listings WHERE user_id = _user_id;
  DELETE FROM public.favorites WHERE user_id = _user_id;
  DELETE FROM public.listing_reports WHERE user_id = _user_id;
  DELETE FROM public.listing_promotion_requests WHERE user_id = _user_id;
  DELETE FROM public.saved_searches WHERE user_id = _user_id;
  UPDATE public.blog_posts SET author_id = NULL WHERE author_id = _user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_delete_account_data(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_account_data(uuid) TO service_role;