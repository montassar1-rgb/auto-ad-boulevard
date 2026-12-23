-- Suspended administrators lose the admin role everywhere it is checked.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
      AND (_user_id = (SELECT auth.uid()) OR (SELECT auth.role()) = 'service_role')
  ) AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = _user_id)
$function$;

-- An administrator cannot suspend their own account (it would remove the only way back).
ALTER POLICY "Admins suspend accounts" ON public.suspended_accounts
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)) AND user_id <> (SELECT auth.uid()));

-- Suspended members cannot edit their profile (the name is copied onto their listings).
ALTER POLICY "Users update own profile" ON public.profiles
  USING (((id = (SELECT auth.uid())) AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())))
         OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)))
  WITH CHECK (((id = (SELECT auth.uid())) AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())))
         OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

-- Suspended members cannot read their conversations (messages follow this policy).
ALTER POLICY "Participants read conversations" ON public.conversations
  USING (((buyer_id = (SELECT auth.uid())) OR (seller_id = (SELECT auth.uid())))
         AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())));

-- Suspended sellers cannot replace or remove listing photos.
ALTER POLICY "Sellers delete own listing photos" ON storage.objects
  USING ((bucket_id = 'listing-photos') AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)
         AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())));
ALTER POLICY "Sellers upload own listing photos" ON storage.objects
  WITH CHECK ((bucket_id = 'listing-photos') AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)
         AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())));

-- Signup date is set by the database; account type and country stay admin-only after signup.
CREATE OR REPLACE FUNCTION public.protect_profile_account_type()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN NEW.created_at := now(); END IF;
    RETURN NEW;
  END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  NEW.created_at := OLD.created_at;
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF NEW.account_type IS DISTINCT FROM OLD.account_type OR NEW.country IS DISTINCT FROM OLD.country THEN
    RAISE EXCEPTION 'Seul l''administrateur peut changer le type de compte' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;

-- Export sellers need the administrator's approval before listing, like professionals.
CREATE OR REPLACE FUNCTION public.require_approved_listing_professional()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
 IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.user_id AND p.account_type IN ('garage','export'))
 AND NOT EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = NEW.user_id) THEN
   IF TG_OP = 'INSERT' OR NEW.status = 'active' THEN
     RAISE EXCEPTION 'Votre compte professionnel est en attente de validation par l''administrateur' USING ERRCODE = '42501';
   END IF;
 END IF;
 RETURN NEW;
END;
$function$;

-- Publication date is set by the database on insert.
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
 ELSE NEW.user_id := auth.uid(); NEW.created_at := now(); END IF;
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
 ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
   IF OLD.status = 'active' AND NEW.status = 'sold' THEN
     NULL;
   -- Putting a sold car back on sale needs the administrator's validation again.
   ELSIF OLD.status = 'sold' AND NEW.status = 'active' THEN
     NEW.status := 'pending';
   ELSE
     RAISE EXCEPTION 'Seul l''administrateur peut valider une annonce' USING ERRCODE = '42501';
   END IF;
 END IF;
 RETURN NEW;
END;
$function$;