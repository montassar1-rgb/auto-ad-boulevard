ALTER TABLE public.new_car_reviews ADD COLUMN parent_id uuid REFERENCES public.new_car_reviews(id) ON DELETE CASCADE;
ALTER TABLE public.new_car_reviews ALTER COLUMN rating SET DEFAULT 1;
COMMENT ON COLUMN public.new_car_reviews.rating IS 'DEPRECATED: star ratings are no longer used; retained for compatibility.';
DROP INDEX public.new_car_reviews_model_user;
DROP INDEX public.new_car_reviews_version_user;
CREATE UNIQUE INDEX new_car_reviews_model_user ON public.new_car_reviews(car_id,user_id) WHERE version_id IS NULL AND parent_id IS NULL;
CREATE UNIQUE INDEX new_car_reviews_version_user ON public.new_car_reviews(version_id,user_id) WHERE version_id IS NOT NULL AND parent_id IS NULL;
CREATE INDEX new_car_reviews_parent_date ON public.new_car_reviews(parent_id,created_at,id);
CREATE OR REPLACE FUNCTION public.validate_new_car_review() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.car_id IS DISTINCT FROM OLD.car_id OR NEW.version_id IS DISTINCT FROM OLD.version_id OR NEW.parent_id IS DISTINCT FROM OLD.parent_id) THEN RAISE EXCEPTION 'La page, le commentaire parent et l’auteur ne peuvent pas être changés.'; END IF;
 IF NEW.version_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.new_car_versions WHERE id=NEW.version_id AND car_id=NEW.car_id) THEN RAISE EXCEPTION 'La version ne correspond pas au modèle.'; END IF;
 IF NEW.parent_id IS NOT NULL THEN
 PERFORM 1 FROM public.new_car_reviews WHERE id=NEW.parent_id FOR SHARE;
 IF NOT EXISTS(SELECT 1 FROM public.new_car_reviews WHERE id=NEW.parent_id AND parent_id IS NULL AND car_id=NEW.car_id AND version_id IS NOT DISTINCT FROM NEW.version_id) THEN RAISE EXCEPTION 'Répondez à un commentaire principal de cette même page.'; END IF;
 END IF;
 NEW.body:=btrim(NEW.body);
 IF NEW.body ~* '(https?://|www\.|[[:alnum:]-]+\.(com|fr|tn|net|org)([^[:alpha:]]|$))' OR NEW.body ~ '(\+?[0-9][ .()-]*){8,}' THEN RAISE EXCEPTION 'Les liens et numéros de téléphone ne sont pas autorisés dans les commentaires.'; END IF;
 SELECT display_name,account_type INTO NEW.author_name,NEW.author_type FROM public.profiles WHERE id=NEW.user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Complétez votre profil avant de commenter.'; END IF;
 IF TG_OP='INSERT' THEN NEW.created_at:=now(); ELSE NEW.created_at:=OLD.created_at; END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;