ALTER POLICY "Sellers delete own listings" ON public.listings
  USING (
    (user_id = (SELECT auth.uid())
      AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );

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
    ELSIF NEW.status = 'active'
          AND EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = NEW.user_id) THEN
      -- A suspended account's listing stays hidden; reactivating the account puts it online.
      NEW.status := 'suspended';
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