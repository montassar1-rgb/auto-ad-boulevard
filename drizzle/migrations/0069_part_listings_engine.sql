ALTER TABLE public.part_listings
  ADD COLUMN engine text NOT NULL DEFAULT '',
  ADD CONSTRAINT part_listings_engine_length CHECK (char_length(engine) <= 60);

CREATE OR REPLACE FUNCTION public.set_part_listing_seller()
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
  NEW.vin := upper(btrim(NEW.vin));
  NEW.reference := btrim(NEW.reference);
  -- A motorisation only describes a named model.
  NEW.engine := CASE WHEN NEW.brand = '' OR NEW.model = '' THEN '' ELSE regexp_replace(btrim(NEW.engine), '\s+', ' ', 'g') END;
  IF NOT EXISTS (SELECT 1 FROM public.part_categories c WHERE c.value = NEW.subcategory AND c.parent = NEW.category) THEN
    RAISE EXCEPTION 'Sous-catégorie invalide' USING ERRCODE = '22023';
  END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  is_admin := public.has_role(auth.uid(), 'admin');
  IF TG_OP = 'UPDATE' THEN
    NEW.created_at := OLD.created_at; NEW.user_id := OLD.user_id;
  ELSE
    NEW.user_id := auth.uid(); NEW.created_at := now();
  END IF;
  -- The seller's name and type come from the author's profile, never from the client.
  SELECT * INTO p FROM public.profiles WHERE id = NEW.user_id;
  IF FOUND THEN
    NEW.seller_name := p.display_name;
    NEW.seller_type := CASE WHEN p.account_type IN ('garage','service_pro','export') THEN 'professionnel' ELSE 'particulier' END;
  ELSIF TG_OP = 'INSERT' THEN RAISE EXCEPTION 'Profil requis pour publier une annonce de pièce';
  ELSE
    NEW.seller_name := OLD.seller_name; NEW.seller_type := OLD.seller_type;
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
    -- A professional car seller lists only once the administrator has approved the account.
    IF p.account_type IN ('garage','export')
      AND NOT EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = auth.uid()) THEN
      RAISE EXCEPTION 'Compte professionnel en attente de validation' USING ERRCODE = '42501';
    END IF;
    NEW.status := 'pending'; RETURN NEW;
  END IF;
  content_changed := (NEW.category, NEW.subcategory, NEW.title, NEW.description, NEW.condition, NEW.reference, NEW.brand, NEW.model, NEW.engine, NEW.year, NEW.vin, NEW.price, NEW.city, NEW.delegation, NEW.phone, NEW.images)
    IS DISTINCT FROM
    (OLD.category, OLD.subcategory, OLD.title, OLD.description, OLD.condition, OLD.reference, OLD.brand, OLD.model, OLD.engine, OLD.year, OLD.vin, OLD.price, OLD.city, OLD.delegation, OLD.phone, OLD.images);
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
