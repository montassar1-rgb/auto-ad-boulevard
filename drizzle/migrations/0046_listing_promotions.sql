ALTER TABLE public.listings ADD COLUMN featured_until timestamptz, ADD COLUMN urgent_until timestamptz;
CREATE INDEX listings_featured_until_idx ON public.listings (featured_until) WHERE featured_until IS NOT NULL;

CREATE TABLE public.listing_promotion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('featured','urgent')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, kind)
);
CREATE INDEX listing_promotion_requests_user_idx ON public.listing_promotion_requests (user_id);
GRANT SELECT, INSERT, DELETE ON public.listing_promotion_requests TO authenticated;
GRANT ALL ON public.listing_promotion_requests TO service_role;
ALTER TABLE public.listing_promotion_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Requester or admin reads promotion requests" ON public.listing_promotion_requests
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Professionals request promotion of own active listings" ON public.listing_promotion_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND created_at >= now() - interval '1 minute' AND created_at <= now() + interval '1 minute'
    AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_promotion_requests.listing_id
        AND l.user_id = (SELECT auth.uid())
        AND l.status = 'active'
        AND l.seller_type IN ('garage','export')
    )
  );

CREATE POLICY "Requester or admin removes promotion requests" ON public.listing_promotion_requests
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

-- Activates, extends (days > 0) or removes (days = 0) a promotion and closes the matching request.
CREATE FUNCTION public.admin_set_listing_promotion(_listing_id uuid, _kind text, _days integer)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $$
DECLARE until_ts timestamptz;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Réservé à l''administrateur' USING ERRCODE = '42501';
  END IF;
  IF _kind NOT IN ('featured','urgent') OR _days IS NULL OR _days < 0 OR _days > 90 THEN
    RAISE EXCEPTION 'Mise en avant invalide' USING ERRCODE = '22023';
  END IF;
  until_ts := CASE WHEN _days = 0 THEN NULL ELSE now() + make_interval(days => _days) END;
  IF _kind = 'featured' THEN
    UPDATE public.listings SET featured_until = until_ts WHERE id = _listing_id;
  ELSE
    UPDATE public.listings SET urgent_until = until_ts WHERE id = _listing_id;
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Annonce introuvable' USING ERRCODE = 'P0002'; END IF;
  DELETE FROM public.listing_promotion_requests WHERE listing_id = _listing_id AND kind = _kind;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_listing_promotion(uuid, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_listing_promotion(uuid, text, integer) TO authenticated, service_role;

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
 -- Only the administrator grants or removes a promotion (« À la une », « Urgent »).
 IF NOT is_admin THEN
   IF TG_OP = 'INSERT' THEN NEW.featured_until := NULL; NEW.urgent_until := NULL;
   ELSE NEW.featured_until := OLD.featured_until; NEW.urgent_until := OLD.urgent_until; END IF;
 END IF;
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