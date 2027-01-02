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
  is_pro boolean;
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
    is_pro := p.account_type IN ('service_pro', 'garage');
    NEW.provider_name := p.display_name;
    NEW.provider_type := CASE WHEN is_pro THEN 'professionnel' ELSE 'particulier' END;
    NEW.provider_logo_path := CASE WHEN is_pro THEN p.logo_path ELSE '' END;
    NEW.provider_hours := CASE WHEN is_pro THEN p.opening_hours ELSE '[]'::jsonb END;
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
    -- Service accounts and local car-seller accounts publish services; export accounts do not.
    IF p.account_type NOT IN ('service_particulier','service_pro','particulier','garage') THEN
      RAISE EXCEPTION 'Ce compte ne peut pas publier une annonce de service' USING ERRCODE = '42501';
    END IF;
    -- A professional car seller is shown as a professional, so the administrator approves the account first.
    IF p.account_type = 'garage'
      AND NOT EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = auth.uid()) THEN
      RAISE EXCEPTION 'Votre compte professionnel est en attente de validation par l''administrateur' USING ERRCODE = '42501';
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
         provider_type = CASE WHEN NEW.account_type IN ('service_pro','garage') THEN 'professionnel' ELSE 'particulier' END,
         provider_logo_path = CASE WHEN NEW.account_type IN ('service_pro','garage') THEN NEW.logo_path ELSE '' END,
         provider_hours = CASE WHEN NEW.account_type IN ('service_pro','garage') THEN NEW.opening_hours ELSE '[]'::jsonb END
   WHERE user_id = NEW.id;
  RETURN NEW;
END;
$function$;