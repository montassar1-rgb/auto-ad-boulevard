CREATE OR REPLACE FUNCTION public.protect_profile_account_type()
RETURNS trigger LANGUAGE plpgsql SET search_path TO public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.account_type = 'garage' AND NOT COALESCE(auth.role() = 'service_role' OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin')), false) THEN
      RAISE EXCEPTION 'Le statut Professionnel nécessite la validation de l''administrateur' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF NEW.account_type IS DISTINCT FROM OLD.account_type OR NEW.country IS DISTINCT FROM OLD.country THEN
    RAISE EXCEPTION 'Seul l''administrateur peut changer le type de compte' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_professional_signup BEFORE INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_account_type();