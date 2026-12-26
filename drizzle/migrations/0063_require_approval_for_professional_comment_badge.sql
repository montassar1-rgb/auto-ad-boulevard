CREATE OR REPLACE FUNCTION public.validate_new_car_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
 IF TG_OP='UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.car_id IS DISTINCT FROM OLD.car_id OR NEW.version_id IS DISTINCT FROM OLD.version_id OR NEW.parent_id IS DISTINCT FROM OLD.parent_id) THEN RAISE EXCEPTION 'La page, le commentaire parent et l’auteur ne peuvent pas être changés.'; END IF;
 IF NEW.version_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.new_car_versions WHERE id=NEW.version_id AND car_id=NEW.car_id) THEN RAISE EXCEPTION 'La version ne correspond pas au modèle.'; END IF;
 IF NEW.parent_id IS NOT NULL THEN
 PERFORM 1 FROM public.new_car_reviews WHERE id=NEW.parent_id FOR SHARE;
 IF NOT EXISTS(SELECT 1 FROM public.new_car_reviews WHERE id=NEW.parent_id AND parent_id IS NULL AND car_id=NEW.car_id AND version_id IS NOT DISTINCT FROM NEW.version_id) THEN RAISE EXCEPTION 'Répondez à un commentaire principal de cette même page.'; END IF;
 END IF;
 NEW.body:=btrim(NEW.body);
 IF NEW.body ~* '(https?://|www\.|[[:alnum:]-]+\.(com|fr|tn|net|org)([^[:alpha:]]|$))' OR NEW.body ~ '(\+?[0-9][ .()-]*){8,}' THEN RAISE EXCEPTION 'Les liens et numéros de téléphone ne sont pas autorisés dans les commentaires.'; END IF;
 SELECT p.display_name,
        CASE WHEN p.account_type <> 'particulier'
              AND EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = p.id)
             THEN p.account_type ELSE 'particulier' END
   INTO NEW.author_name, NEW.author_type
   FROM public.profiles p WHERE p.id=NEW.user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Complétez votre profil avant de commenter.'; END IF;
 IF TG_OP='INSERT' THEN NEW.created_at:=now(); ELSE NEW.created_at:=OLD.created_at; END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $function$;