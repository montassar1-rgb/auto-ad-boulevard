CREATE OR REPLACE FUNCTION public.valid_opening_hours(_h jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN jsonb_typeof(_h) <> 'array' THEN false
    WHEN jsonb_array_length(_h) > 7 THEN false
    ELSE NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(_h) e
        WHERE CASE WHEN jsonb_typeof(e) <> 'object' THEN true
          ELSE NOT (e ?& ARRAY['day','open','close'])
            OR (SELECT count(*) FROM jsonb_object_keys(e)) <> 3
            OR jsonb_typeof(e->'day') <> 'number' OR (e->>'day') !~ '^[0-6]$'
            OR jsonb_typeof(e->'open') <> 'string' OR (e->>'open') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
            OR jsonb_typeof(e->'close') <> 'string' OR (e->>'close') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
            OR (e->>'open') >= (e->>'close')
          END)
      AND (SELECT count(DISTINCT e->>'day') FROM jsonb_array_elements(_h) e) = jsonb_array_length(_h)
    END;
$function$;

-- Opening hours: one entry per open day, day 0 = Monday … 6 = Sunday; a missing day is closed.
ALTER TABLE public.profiles
  ADD COLUMN opening_hours jsonb NOT NULL DEFAULT '[]'::jsonb
  CONSTRAINT profiles_opening_hours_check CHECK (public.valid_opening_hours(opening_hours));
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_logo_path_own_folder CHECK (logo_path = '' OR logo_path LIKE id::text || '/%');

ALTER TABLE public.service_listings
  ADD COLUMN provider_logo_path text NOT NULL DEFAULT '',
  ADD COLUMN provider_hours jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE INDEX service_listings_provider_logo_path_idx ON public.service_listings (provider_logo_path) WHERE provider_logo_path <> '';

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
  -- The provider's name, type, logo and opening hours come from the author's profile, never from the client.
  SELECT * INTO p FROM public.profiles WHERE id = NEW.user_id;
  IF FOUND THEN
    NEW.provider_name := p.display_name;
    NEW.provider_type := CASE WHEN p.account_type = 'service_pro' THEN 'professionnel' ELSE 'particulier' END;
    NEW.provider_logo_path := CASE WHEN p.account_type = 'service_pro' THEN p.logo_path ELSE '' END;
    NEW.provider_hours := CASE WHEN p.account_type = 'service_pro' THEN p.opening_hours ELSE '[]'::jsonb END;
  ELSIF TG_OP = 'INSERT' THEN RAISE EXCEPTION 'Profil requis pour publier une annonce de service';
  ELSE
    NEW.provider_name := OLD.provider_name; NEW.provider_type := OLD.provider_type;
    NEW.provider_logo_path := OLD.provider_logo_path; NEW.provider_hours := OLD.provider_hours;
  END IF;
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
    -- Service ads belong to service accounts, independent of car-seller accounts.
    IF p.account_type NOT IN ('service_particulier','service_pro') THEN
      RAISE EXCEPTION 'Un compte Services auto est requis pour publier une annonce de service' USING ERRCODE = '42501';
    END IF;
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

CREATE OR REPLACE FUNCTION public.sync_service_listing_provider()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.service_listings
     SET provider_name = NEW.display_name,
         provider_type = CASE WHEN NEW.account_type = 'service_pro' THEN 'professionnel' ELSE 'particulier' END,
         provider_logo_path = CASE WHEN NEW.account_type = 'service_pro' THEN NEW.logo_path ELSE '' END,
         provider_hours = CASE WHEN NEW.account_type = 'service_pro' THEN NEW.opening_hours ELSE '[]'::jsonb END
   WHERE user_id = NEW.id;
  RETURN NEW;
END;
$function$;

DROP TRIGGER profiles_sync_service_listing_provider ON public.profiles;
CREATE TRIGGER profiles_sync_service_listing_provider
AFTER UPDATE OF display_name, account_type, logo_path, opening_hours ON public.profiles
FOR EACH ROW
WHEN (OLD.display_name IS DISTINCT FROM NEW.display_name OR OLD.account_type IS DISTINCT FROM NEW.account_type
   OR OLD.logo_path IS DISTINCT FROM NEW.logo_path OR OLD.opening_hours IS DISTINCT FROM NEW.opening_hours)
EXECUTE FUNCTION public.sync_service_listing_provider();

-- A service provider's logo is public once one of their ads is online; the administrator sees it while validating.
CREATE OR REPLACE FUNCTION public.public_professional_logo(_path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.logo_path=_path AND p.account_type='garage'
   AND EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id=p.id)
   AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id=p.id))
 OR (_path <> '' AND EXISTS (SELECT 1 FROM public.service_listings sl WHERE sl.provider_logo_path=_path
   AND (sl.status='active' OR public.has_role(auth.uid(), 'admin')))); $function$;

DROP POLICY "Professionals upload own logos" ON storage.objects;
CREATE POLICY "Professionals upload own logos" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'professional-logos'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (
    (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.account_type = 'garage')
      AND EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = (SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.account_type = 'service_pro')
  )
  AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid()))
);