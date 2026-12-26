CREATE TABLE public.service_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_name text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN (
    'diagnostic-inspection','pieces-de-rechange','import-voiture','lavage-entretien',
    'carrosserie-peinture','pneus-jantes','assurance-leasing','mecanique-electrique','location-voitures')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 120),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 20 AND 4000),
  city text NOT NULL CHECK (city IN (
    'Ariana','Béja','Ben Arous','Bizerte','Gabès','Gafsa','Jendouba','Kairouan','Kasserine','Kébili',
    'Le Kef','Mahdia','La Manouba','Médenine','Monastir','Nabeul','Sfax','Sidi Bouzid','Siliana','Sousse',
    'Tataouine','Tozeur','Tunis','Zaghouan')),
  delegation text CHECK (delegation IS NULL OR char_length(delegation) BETWEEN 1 AND 80),
  address text NOT NULL DEFAULT '' CHECK (char_length(address) <= 200),
  phone text NOT NULL CHECK (phone ~ '^\+?[0-9 ]{8,20}$'),
  images text[] NOT NULL DEFAULT '{}' CHECK (cardinality(images) <= 6),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','rejected','suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX service_listings_user_idx ON public.service_listings (user_id, created_at DESC);
CREATE INDEX service_listings_public_idx ON public.service_listings (status, category, city, created_at DESC);

GRANT SELECT ON public.service_listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_listings TO authenticated;
GRANT ALL ON public.service_listings TO service_role;

ALTER TABLE public.service_listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public reads active services" ON public.service_listings
  FOR SELECT TO anon USING (status = 'active');

CREATE POLICY "Signed-in reads active or own services" ON public.service_listings
  FOR SELECT TO authenticated
  USING (status = 'active' OR user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Members create own services" ON public.service_listings
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Members update own services" ON public.service_listings
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Members delete own services" ON public.service_listings
  FOR DELETE TO authenticated
  USING ((user_id = (SELECT auth.uid())
      AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.set_service_listing_owner()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  p public.profiles%ROWTYPE;
  is_admin boolean;
  is_suspended boolean;
  content_changed boolean;
BEGIN
  IF NEW.delegation = '' THEN NEW.delegation := NULL; END IF;
  -- Photos are only the files this site stores for the author.
  IF EXISTS (SELECT 1 FROM unnest(NEW.images) u
             WHERE u !~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/sign/listing-photos/') THEN
    RAISE EXCEPTION 'Photo non acceptée' USING ERRCODE = '22023';
  END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  is_admin := public.has_role(auth.uid(), 'admin');
  IF TG_OP = 'UPDATE' THEN
    NEW.created_at := OLD.created_at; NEW.user_id := OLD.user_id;
  ELSE
    NEW.user_id := auth.uid(); NEW.created_at := now();
  END IF;
  -- The provider's name comes from the author's profile, never from the client.
  SELECT * INTO p FROM public.profiles WHERE id = NEW.user_id;
  IF FOUND THEN NEW.provider_name := p.display_name;
  ELSIF TG_OP = 'INSERT' THEN RAISE EXCEPTION 'Profil requis pour publier une annonce de service';
  ELSE NEW.provider_name := OLD.provider_name; END IF;
  IF is_admin THEN
    IF TG_OP = 'INSERT' THEN NEW.status := 'active';
    ELSIF NEW.status = 'active'
      AND EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = NEW.user_id) THEN
      NEW.status := 'suspended';
    END IF;
    RETURN NEW;
  END IF;
  is_suspended := EXISTS (SELECT 1 FROM public.suspended_accounts WHERE user_id = auth.uid());
  IF TG_OP = 'INSERT' THEN
    IF is_suspended THEN RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501'; END IF;
    NEW.status := 'pending'; RETURN NEW;
  END IF;
  content_changed := (NEW.category, NEW.title, NEW.description, NEW.city, NEW.delegation, NEW.address, NEW.phone, NEW.images)
    IS DISTINCT FROM
    (OLD.category, OLD.title, OLD.description, OLD.city, OLD.delegation, OLD.address, OLD.phone, OLD.images);
  IF is_suspended AND (content_changed OR NEW.status IS DISTINCT FROM OLD.status) THEN
    RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501';
  END IF;
  IF content_changed THEN NEW.status := 'pending';
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Seul l''administrateur peut valider une annonce' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER set_service_listing_owner
  BEFORE INSERT OR UPDATE ON public.service_listings
  FOR EACH ROW EXECUTE FUNCTION public.set_service_listing_owner();

CREATE OR REPLACE FUNCTION public.apply_account_suspension()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.listings SET status = 'suspended' WHERE user_id = NEW.user_id AND status = 'active';
    UPDATE public.service_listings SET status = 'suspended' WHERE user_id = NEW.user_id AND status = 'active';
    RETURN NEW;
  END IF;
  UPDATE public.listings SET status = 'active' WHERE user_id = OLD.user_id AND status = 'suspended';
  UPDATE public.service_listings SET status = 'active' WHERE user_id = OLD.user_id AND status = 'suspended';
  RETURN OLD;
END;
$function$;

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
  DELETE FROM public.favorites WHERE user_id = _user_id;
  DELETE FROM public.listing_reports WHERE user_id = _user_id;
  DELETE FROM public.listing_promotion_requests WHERE user_id = _user_id;
  DELETE FROM public.saved_searches WHERE user_id = _user_id;
  UPDATE public.blog_posts SET author_id = NULL WHERE author_id = _user_id;
END;
$function$;