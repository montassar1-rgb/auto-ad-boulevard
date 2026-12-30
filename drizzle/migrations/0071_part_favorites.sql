CREATE TABLE public.part_favorites (
  user_id uuid NOT NULL,
  part_id uuid NOT NULL REFERENCES public.part_listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, part_id)
);
CREATE INDEX part_favorites_part_idx ON public.part_favorites (part_id);
CREATE INDEX part_favorites_user_created_idx ON public.part_favorites (user_id, created_at DESC);

GRANT SELECT, INSERT, DELETE ON public.part_favorites TO authenticated;
GRANT ALL ON public.part_favorites TO service_role;

ALTER TABLE public.part_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read own part favorites" ON public.part_favorites
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Members add own part favorites" ON public.part_favorites
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Members remove own part favorites" ON public.part_favorites
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.admin_delete_account_data(_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Read the role table directly: has_role is false for a suspended administrator.
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin') THEN
    RAISE EXCEPTION 'Un compte administrateur ne peut pas être supprimé' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.listings WHERE user_id = _user_id;
  DELETE FROM public.service_listings WHERE user_id = _user_id;
  DELETE FROM public.part_listings WHERE user_id = _user_id;
  DELETE FROM public.favorites WHERE user_id = _user_id;
  DELETE FROM public.part_favorites WHERE user_id = _user_id;
  DELETE FROM public.listing_reports WHERE user_id = _user_id;
  DELETE FROM public.listing_promotion_requests WHERE user_id = _user_id;
  DELETE FROM public.saved_searches WHERE user_id = _user_id;
  UPDATE public.blog_posts SET author_id = NULL WHERE author_id = _user_id;
END;
$function$;