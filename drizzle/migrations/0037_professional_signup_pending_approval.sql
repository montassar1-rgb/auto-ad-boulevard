CREATE OR REPLACE FUNCTION public.protect_profile_account_type()
RETURNS trigger LANGUAGE plpgsql SET search_path TO public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN RETURN NEW; END IF;
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF NEW.account_type IS DISTINCT FROM OLD.account_type OR NEW.country IS DISTINCT FROM OLD.country THEN
    RAISE EXCEPTION 'Seul l''administrateur peut changer le type de compte' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE FUNCTION public.require_approved_listing_professional()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.user_id AND p.account_type = 'garage')
 AND NOT EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = NEW.user_id) THEN
   IF TG_OP = 'INSERT' OR NEW.status = 'active' THEN
     RAISE EXCEPTION 'Votre compte professionnel est en attente de validation par l''administrateur' USING ERRCODE = '42501';
   END IF;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.require_approved_listing_professional() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER z_require_approved_listing_professional BEFORE INSERT OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.require_approved_listing_professional();