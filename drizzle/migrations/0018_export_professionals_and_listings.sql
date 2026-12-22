ALTER TABLE public.profiles ADD COLUMN country text;
ALTER TABLE public.profiles DROP CONSTRAINT profiles_account_type_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_account_type_check
  CHECK (account_type = ANY (ARRAY['particulier'::text, 'garage'::text, 'export'::text]));
ALTER TABLE public.profiles ADD CONSTRAINT profiles_export_country CHECK (
  (account_type <> 'export' OR country IS NOT NULL)
  AND (country IS NULL OR country = ANY (ARRAY[
    'Allemagne','Autriche','Belgique','Bulgarie','Croatie','Danemark','Espagne','Finlande','France','Grèce',
    'Hongrie','Irlande','Italie','Luxembourg','Norvège','Pays-Bas','Pologne','Portugal','République tchèque',
    'Roumanie','Royaume-Uni','Slovaquie','Slovénie','Suède','Suisse',
    'Chine',
    'Arabie saoudite','Bahreïn','Émirats arabes unis','Koweït','Oman','Qatar'
  ]::text[]))
);

ALTER TABLE public.listings ADD COLUMN condition text NOT NULL DEFAULT 'occasion';
ALTER TABLE public.listings ADD COLUMN origin_country text;
ALTER TABLE public.listings ADD CONSTRAINT listings_condition_check
  CHECK (condition = ANY (ARRAY['neuf'::text, 'occasion'::text]));
ALTER TABLE public.listings DROP CONSTRAINT listings_seller_type_check;
ALTER TABLE public.listings ADD CONSTRAINT listings_seller_type_check
  CHECK (seller_type = ANY (ARRAY['particulier'::text, 'garage'::text, 'export'::text]));
ALTER TABLE public.listings ADD CONSTRAINT listings_export_origin
  CHECK ((seller_type = 'export') = (origin_country IS NOT NULL));
ALTER TABLE public.listings ADD CONSTRAINT listings_new_condition_export_only
  CHECK (condition = 'occasion' OR seller_type = 'export');
CREATE INDEX listings_export_idx ON public.listings (origin_country, created_at DESC)
  WHERE seller_type = 'export' AND status = 'active';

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
 -- Only export sellers may offer new cars.
 IF NEW.seller_type <> 'export' THEN NEW.condition := 'occasion'; END IF;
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
 NEW.price, NEW.description, NEW.images, NEW.city, NEW.phone, NEW.color,
 NEW.engine_cc, NEW.fiscal_hp, NEW.body_type, NEW.battery, NEW.recharge_ac, NEW.recharge_dc, NEW.condition)
 IS DISTINCT FROM
 (OLD.title, OLD.brand, OLD.model, OLD.year, OLD.mileage, OLD.fuel, OLD.gearbox,
 OLD.price, OLD.description, OLD.images, OLD.city, OLD.phone, OLD.color,
 OLD.engine_cc, OLD.fiscal_hp, OLD.body_type, OLD.battery, OLD.recharge_ac, OLD.recharge_dc, OLD.condition);
 IF is_suspended AND (content_changed OR NEW.status IS DISTINCT FROM OLD.status) THEN
 RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501'; END IF;
 IF content_changed THEN NEW.status := 'pending';
 ELSIF NEW.status IS DISTINCT FROM OLD.status AND NOT (OLD.status IN ('active', 'sold') AND NEW.status IN ('active', 'sold')) THEN
 RAISE EXCEPTION 'Seul l''administrateur peut valider une annonce' USING ERRCODE = '42501'; END IF;
 RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_listing_seller()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.listings
     SET seller_name = NEW.display_name,
         seller_type = NEW.account_type,
         origin_country = CASE WHEN NEW.account_type = 'export' THEN NEW.country END,
         condition = CASE WHEN NEW.account_type = 'export' THEN condition ELSE 'occasion' END
   WHERE user_id = NEW.id;
  RETURN NEW;
END;
$function$;