ALTER TABLE public.listings DROP CONSTRAINT listings_status_check;
ALTER TABLE public.listings ADD CONSTRAINT listings_status_check
  CHECK (status IN ('pending', 'active', 'sold', 'rejected', 'suspended'));
ALTER TABLE public.listings ALTER COLUMN status SET DEFAULT 'pending';
CREATE INDEX IF NOT EXISTS listings_status_created_idx ON public.listings (status, created_at DESC);

CREATE TABLE public.suspended_accounts (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.suspended_accounts TO authenticated;
GRANT ALL ON public.suspended_accounts TO service_role;
ALTER TABLE public.suspended_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own suspension or admin reads suspensions" ON public.suspended_accounts
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins suspend accounts" ON public.suspended_accounts
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins reactivate accounts" ON public.suspended_accounts
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

ALTER POLICY "Signed-in reads active or own listings" ON public.listings
  USING (status = 'active' OR user_id = (SELECT auth.uid())
         OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
ALTER POLICY "Sellers update own listings" ON public.listings
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
ALTER POLICY "Sellers delete own listings" ON public.listings
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
ALTER POLICY "Users read own profile" ON public.profiles
  USING (id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
ALTER POLICY "Users update own profile" ON public.profiles
  USING (id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK (id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins read listing photos" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'listing-photos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete listing photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'listing-photos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.set_listing_seller()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  p public.profiles%ROWTYPE;
  is_admin boolean;
  is_suspended boolean;
  content_changed boolean := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  is_admin := public.has_role(auth.uid(), 'admin');

  IF TG_OP = 'UPDATE' THEN
    NEW.created_at := OLD.created_at;
    NEW.user_id := OLD.user_id;
  ELSE
    NEW.user_id := auth.uid();
  END IF;

  -- The seller shown on a listing always comes from its owner's profile.
  SELECT * INTO p FROM public.profiles WHERE id = NEW.user_id;
  IF FOUND THEN
    NEW.seller_type := p.account_type;
    NEW.seller_name := p.display_name;
  ELSIF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'Profil vendeur requis pour publier une annonce';
  ELSE
    NEW.seller_type := OLD.seller_type;
    NEW.seller_name := OLD.seller_name;
  END IF;

  IF is_admin THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'active';
    END IF;
    RETURN NEW;
  END IF;

  is_suspended := EXISTS (SELECT 1 FROM public.suspended_accounts WHERE user_id = auth.uid());

  IF TG_OP = 'INSERT' THEN
    IF is_suspended THEN
      RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501';
    END IF;
    -- Only the administrator puts a listing online.
    NEW.status := 'pending';
    RETURN NEW;
  END IF;

  content_changed := (NEW.title, NEW.brand, NEW.model, NEW.year, NEW.mileage, NEW.fuel, NEW.gearbox,
                      NEW.price, NEW.description, NEW.images, NEW.city, NEW.phone, NEW.color,
                      NEW.engine_cc, NEW.fiscal_hp, NEW.body_type)
                     IS DISTINCT FROM
                     (OLD.title, OLD.brand, OLD.model, OLD.year, OLD.mileage, OLD.fuel, OLD.gearbox,
                      OLD.price, OLD.description, OLD.images, OLD.city, OLD.phone, OLD.color,
                      OLD.engine_cc, OLD.fiscal_hp, OLD.body_type);

  IF is_suspended AND (content_changed OR NEW.status IS DISTINCT FROM OLD.status) THEN
    RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501';
  END IF;

  IF content_changed THEN
    -- Changed content must be validated again.
    NEW.status := 'pending';
  ELSIF NEW.status IS DISTINCT FROM OLD.status
        AND NOT (OLD.status IN ('active', 'sold') AND NEW.status IN ('active', 'sold')) THEN
    RAISE EXCEPTION 'Seul l''administrateur peut valider une annonce' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;

-- Suspending an account hides its online listings; reactivating puts them back.
CREATE FUNCTION public.apply_account_suspension()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.listings SET status = 'suspended' WHERE user_id = NEW.user_id AND status = 'active';
    RETURN NEW;
  END IF;
  UPDATE public.listings SET status = 'active' WHERE user_id = OLD.user_id AND status = 'suspended';
  RETURN OLD;
END;
$function$;
CREATE TRIGGER suspended_accounts_apply
  AFTER INSERT OR DELETE ON public.suspended_accounts
  FOR EACH ROW EXECUTE FUNCTION public.apply_account_suspension();

-- A changed seller name or type shows on the seller's listings (the listing trigger rereads the profile).
CREATE FUNCTION public.sync_listing_seller()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.listings
     SET seller_name = NEW.display_name, seller_type = NEW.account_type
   WHERE user_id = NEW.id;
  RETURN NEW;
END;
$function$;
CREATE TRIGGER profiles_sync_listing_seller
  AFTER UPDATE OF display_name, account_type ON public.profiles
  FOR EACH ROW
  WHEN (OLD.display_name IS DISTINCT FROM NEW.display_name OR OLD.account_type IS DISTINCT FROM NEW.account_type)
  EXECUTE FUNCTION public.sync_listing_seller();

CREATE FUNCTION public.admin_list_accounts(_search text DEFAULT '', _type text DEFAULT '')
RETURNS TABLE (
  id uuid, email text, account_type text, display_name text, phone text, city text,
  created_at timestamptz, suspended boolean, listings_count bigint
)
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
         (SELECT count(*) FROM public.listings l WHERE l.user_id = p.id)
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
REVOKE EXECUTE ON FUNCTION public.admin_list_accounts(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_accounts(text, text) TO authenticated, service_role;