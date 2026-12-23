CREATE TABLE public.approved_professionals (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.approved_professionals TO authenticated;
GRANT ALL ON public.approved_professionals TO service_role;
ALTER TABLE public.approved_professionals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own approval or admin reads approvals" ON public.approved_professionals
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins approve professionals" ON public.approved_professionals
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins withdraw approvals" ON public.approved_professionals
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- Professionals already listed stay visible.
INSERT INTO public.approved_professionals (user_id)
SELECT id FROM public.profiles WHERE account_type = 'garage';

CREATE OR REPLACE FUNCTION public.public_professionals(_id uuid DEFAULT NULL::uuid, _search text DEFAULT ''::text, _city text DEFAULT ''::text, _offset integer DEFAULT 0)
 RETURNS TABLE(id uuid, display_name text, city text, phone text, full_address text, logo_path text, listings_count bigint, total_count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 SELECT p.id,p.display_name,p.city,p.phone,p.full_address,p.logo_path,(SELECT count(*) FROM public.listings l WHERE l.user_id=p.id AND l.status='active'),count(*) OVER()
 FROM public.profiles p WHERE p.account_type='garage'
   AND EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id=p.id)
   AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id=p.id) AND (_id IS NULL OR p.id=_id) AND (coalesce(_search,'')='' OR position(lower(left(_search,80)) in lower(p.display_name))>0) AND (coalesce(_city,'')='' OR position(lower(left(_city,60)) in lower(p.city))>0)
 ORDER BY p.display_name,p.id LIMIT 12 OFFSET greatest(0,least(coalesce(_offset,0),100000)); $function$;

CREATE OR REPLACE FUNCTION public.public_professional_logo(_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.logo_path=_path AND p.account_type='garage'
  AND EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id=p.id)
  AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id=p.id)); $function$;

DROP FUNCTION public.admin_list_accounts(text, text);
CREATE FUNCTION public.admin_list_accounts(_search text DEFAULT ''::text, _type text DEFAULT ''::text)
 RETURNS TABLE(id uuid, email text, account_type text, display_name text, phone text, city text, created_at timestamp with time zone, suspended boolean, listings_count bigint, approved boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Accès réservé à l''administrateur' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT p.id, u.email::text, p.account_type, p.display_name, p.phone, p.city, p.created_at,
         EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = p.id),
         (SELECT count(*) FROM public.listings l WHERE l.user_id = p.id),
         EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = p.id)
    FROM public.profiles p
    LEFT JOIN auth.users u ON u.id = p.id
   WHERE (_type = '' OR p.account_type = _type)
     AND (_search = ''
          OR p.display_name ILIKE '%' || _search || '%'
          OR u.email ILIKE '%' || _search || '%'
          OR p.phone ILIKE '%' || _search || '%'
          OR p.city ILIKE '%' || _search || '%')
   ORDER BY p.created_at DESC, p.id
   LIMIT 500;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_list_accounts(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_accounts(text, text) TO authenticated, service_role;