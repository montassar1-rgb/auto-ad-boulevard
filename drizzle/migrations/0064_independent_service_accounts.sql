ALTER TABLE public.profiles DROP CONSTRAINT profiles_account_type_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_account_type_check
  CHECK (account_type = ANY (ARRAY['particulier','garage','export','service_particulier','service_pro']));

ALTER TABLE public.service_listings
  ADD COLUMN provider_type text NOT NULL DEFAULT 'particulier'
  CONSTRAINT service_listings_provider_type_check CHECK (provider_type IN ('particulier','professionnel'));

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
  -- The provider's name and type come from the author's profile, never from the client.
  SELECT * INTO p FROM public.profiles WHERE id = NEW.user_id;
  IF FOUND THEN
    NEW.provider_name := p.display_name;
    NEW.provider_type := CASE WHEN p.account_type = 'service_pro' THEN 'professionnel' ELSE 'particulier' END;
  ELSIF TG_OP = 'INSERT' THEN RAISE EXCEPTION 'Profil requis pour publier une annonce de service';
  ELSE NEW.provider_name := OLD.provider_name; NEW.provider_type := OLD.provider_type; END IF;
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

CREATE OR REPLACE FUNCTION public.require_approved_listing_professional()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
 IF TG_OP = 'INSERT' AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.user_id AND p.account_type IN ('service_particulier','service_pro')) THEN
   RAISE EXCEPTION 'Un compte Services auto ne peut pas déposer d''annonce de voiture' USING ERRCODE = '42501';
 END IF;
 IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.user_id AND p.account_type IN ('garage','export'))
 AND NOT EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = NEW.user_id) THEN
   IF TG_OP = 'INSERT' OR NEW.status = 'active' THEN
     RAISE EXCEPTION 'Votre compte professionnel est en attente de validation par l''administrateur' USING ERRCODE = '42501';
   END IF;
 END IF;
 RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_list_accounts(_search text DEFAULT ''::text, _type text DEFAULT ''::text)
 RETURNS TABLE(id uuid, email text, account_type text, display_name text, phone text, city text, created_at timestamp with time zone, suspended boolean, listings_count bigint, approved boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Accès réservé à l''administrateur' USING ERRCODE = '42501';
  END IF;
  -- _type: '' for every account, 'services' or 'vehicules' for one family, or an exact account type.
  RETURN QUERY
  SELECT p.id, u.email::text, p.account_type, p.display_name, p.phone, p.city, p.created_at,
         EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = p.id),
         CASE WHEN p.account_type IN ('service_particulier','service_pro')
              THEN (SELECT count(*) FROM public.service_listings sl WHERE sl.user_id = p.id)
              ELSE (SELECT count(*) FROM public.listings l WHERE l.user_id = p.id) END,
         EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = p.id)
    FROM public.profiles p
    LEFT JOIN auth.users u ON u.id = p.id
   WHERE (_type = ''
          OR (_type = 'services' AND p.account_type IN ('service_particulier','service_pro'))
          OR (_type = 'vehicules' AND p.account_type NOT IN ('service_particulier','service_pro'))
          OR p.account_type = _type)
     AND (_search = ''
          OR p.display_name ILIKE '%' || _search || '%'
          OR u.email ILIKE '%' || _search || '%'
          OR p.phone ILIKE '%' || _search || '%'
          OR p.city ILIKE '%' || _search || '%')
   ORDER BY p.created_at DESC, p.id
   LIMIT 500;
END;
$function$;