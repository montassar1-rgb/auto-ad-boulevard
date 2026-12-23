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
 IF NEW.fuel <> 'electrique' THEN
   NEW.battery := NULL; NEW.recharge_ac := NULL; NEW.recharge_dc := NULL;
 END IF;
 -- A hidden number is never stored on the listing: public readers can select every listing column.
 IF NOT NEW.phone_visible THEN NEW.phone := ''; END IF;
 IF auth.uid() IS NULL THEN RETURN NEW; END IF;
 is_admin := public.has_role(auth.uid(), 'admin');
 IF TG_OP = 'UPDATE' THEN
   NEW.created_at := OLD.created_at; NEW.user_id := OLD.user_id;
 ELSE NEW.user_id := auth.uid(); END IF;
 SELECT * INTO p FROM public.profiles WHERE id = NEW.user_id;
 IF FOUND THEN
   NEW.seller_type := p.account_type; NEW.seller_name := p.display_name;
   -- The origin country comes from the export seller's profile, never from the client.
   NEW.origin_country := CASE WHEN p.account_type = 'export' THEN p.country END;
 ELSIF TG_OP = 'INSERT' THEN RAISE EXCEPTION 'Profil vendeur requis pour publier une annonce';
 ELSE NEW.seller_type := OLD.seller_type; NEW.seller_name := OLD.seller_name; NEW.origin_country := OLD.origin_country; END IF;
 -- Only export sellers may offer new cars or price in a foreign currency.
 IF NEW.seller_type <> 'export' THEN NEW.condition := 'occasion'; NEW.currency := 'TND'; END IF;
 IF is_admin THEN
   IF TG_OP = 'INSERT' THEN NEW.status := 'active';
   ELSIF NEW.status = 'active' AND EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = NEW.user_id) THEN NEW.status := 'suspended'; END IF;
   RETURN NEW;
 END IF;
 is_suspended := EXISTS (SELECT 1 FROM public.suspended_accounts WHERE user_id = auth.uid());
 IF TG_OP = 'INSERT' THEN
   IF is_suspended THEN RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501'; END IF;
   NEW.status := 'pending'; RETURN NEW;
 END IF;
 content_changed := (NEW.title, NEW.brand, NEW.model, NEW.year, NEW.mileage, NEW.fuel, NEW.gearbox,
 NEW.price, NEW.description, NEW.images, NEW.city, NEW.delegation, NEW.phone, NEW.phone_visible, NEW.color,
 NEW.engine_cc, NEW.fiscal_hp, NEW.body_type, NEW.battery, NEW.recharge_ac, NEW.recharge_dc, NEW.condition, NEW.currency)
 IS DISTINCT FROM
 (OLD.title, OLD.brand, OLD.model, OLD.year, OLD.mileage, OLD.fuel, OLD.gearbox,
 OLD.price, OLD.description, OLD.images, OLD.city, OLD.delegation, OLD.phone, OLD.phone_visible, OLD.color,
 OLD.engine_cc, OLD.fiscal_hp, OLD.body_type, OLD.battery, OLD.recharge_ac, OLD.recharge_dc, OLD.condition, OLD.currency);
 IF is_suspended AND (content_changed OR NEW.status IS DISTINCT FROM OLD.status) THEN
 RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501'; END IF;
 IF content_changed THEN NEW.status := 'pending';
 ELSIF NEW.status IS DISTINCT FROM OLD.status AND NOT (OLD.status IN ('active', 'sold') AND NEW.status IN ('active', 'sold')) THEN
 RAISE EXCEPTION 'Seul l''administrateur peut valider une annonce' USING ERRCODE = '42501'; END IF;
 RETURN NEW;
END;
$function$;

ALTER TABLE public.listings DROP CONSTRAINT listings_phone_check;
UPDATE public.listings SET phone = '' WHERE NOT phone_visible AND phone <> '';
ALTER TABLE public.listings ADD CONSTRAINT listings_phone_check
  CHECK (CASE WHEN phone_visible THEN char_length(phone) BETWEEN 6 AND 20 ELSE phone = '' END);

CREATE OR REPLACE FUNCTION public.protect_profile_account_type()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Members edit their own contact details; the kind of seller they are is the administrator's decision.
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF NEW.account_type IS DISTINCT FROM OLD.account_type OR NEW.country IS DISTINCT FROM OLD.country THEN
    RAISE EXCEPTION 'Seul l''administrateur peut changer le type de compte' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.protect_profile_account_type() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER protect_profile_account_type
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_account_type();