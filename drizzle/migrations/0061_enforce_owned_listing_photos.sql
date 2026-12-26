-- A photo added to an ad must be a file its own seller uploaded: every image link is publicly
-- readable, so without this a member could display another seller's photo on their ad.
CREATE FUNCTION public.enforce_owned_listing_photos() RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  folders text;
BEGIN
  -- Privileged maintenance (no signed-in caller) is not restricted.
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.images IS NOT DISTINCT FROM OLD.images THEN RETURN NEW; END IF;
  folders := NEW.user_id::text;
  -- The administrator may add photos they uploaded themselves to an ad they edit.
  IF public.has_role(auth.uid(), 'admin') THEN folders := folders || '|' || auth.uid()::text; END IF;
  IF EXISTS (
    SELECT 1 FROM unnest(NEW.images) u
     -- Photos already on the ad are kept as they are; only added ones are checked.
     WHERE (TG_OP = 'INSERT' OR u <> ALL (OLD.images))
       AND u !~ ('^https://[a-z0-9-]+\.(supabase\.co|lovable\.cloud)/storage/v1/object/sign/listing-photos/('
                 || folders || ')/[A-Za-z0-9_-]+\.[a-z0-9]+\?token=[A-Za-z0-9._-]+$')
  ) THEN
    RAISE EXCEPTION 'Photo non acceptée' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_owned_listing_photos() FROM PUBLIC, anon, authenticated;

-- Named to run after the triggers that pin user_id to the real owner.
CREATE TRIGGER zz_enforce_owned_listing_photos
  BEFORE INSERT OR UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_owned_listing_photos();
CREATE TRIGGER zz_enforce_owned_listing_photos
  BEFORE INSERT OR UPDATE ON public.service_listings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_owned_listing_photos();

-- The service trigger's own photo check accepted any seller's folder and only one backend
-- address; the shared rule above replaces it.
CREATE OR REPLACE FUNCTION public.set_service_listing_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  p public.profiles%ROWTYPE;
  is_admin boolean;
  is_suspended boolean;
  content_changed boolean;
BEGIN
  IF NEW.delegation = '' THEN NEW.delegation := NULL; END IF;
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