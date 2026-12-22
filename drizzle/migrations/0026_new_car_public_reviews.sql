CREATE TABLE public.new_car_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 car_id uuid NOT NULL REFERENCES public.new_cars(id) ON DELETE CASCADE,
 version_id uuid REFERENCES public.new_car_versions(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 author_name text NOT NULL DEFAULT '',
 author_type text NOT NULL DEFAULT 'particulier',
 rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
 body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX new_car_reviews_model_user ON public.new_car_reviews(car_id,user_id) WHERE version_id IS NULL;
CREATE UNIQUE INDEX new_car_reviews_version_user ON public.new_car_reviews(version_id,user_id) WHERE version_id IS NOT NULL;
CREATE INDEX new_car_reviews_car_date ON public.new_car_reviews(car_id,created_at DESC,id DESC);
CREATE INDEX new_car_reviews_version_date ON public.new_car_reviews(version_id,created_at DESC,id DESC);
CREATE INDEX new_car_reviews_user ON public.new_car_reviews(user_id);
GRANT SELECT ON public.new_car_reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.new_car_reviews TO authenticated;
GRANT ALL ON public.new_car_reviews TO service_role;
ALTER TABLE public.new_car_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads reviews" ON public.new_car_reviews FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY "Members add own reviews" ON public.new_car_reviews FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND NOT EXISTS(SELECT 1 FROM public.suspended_accounts WHERE user_id=(select auth.uid())));
CREATE POLICY "Members edit own reviews" ON public.new_car_reviews FOR UPDATE TO authenticated USING (user_id=(select auth.uid()) AND NOT EXISTS(SELECT 1 FROM public.suspended_accounts WHERE user_id=(select auth.uid()))) WITH CHECK (user_id=(select auth.uid()) AND NOT EXISTS(SELECT 1 FROM public.suspended_accounts WHERE user_id=(select auth.uid())));
CREATE POLICY "Owner or admin deletes reviews" ON public.new_car_reviews FOR DELETE TO authenticated USING (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE FUNCTION public.validate_new_car_review() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF TG_OP='UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.car_id IS DISTINCT FROM OLD.car_id OR NEW.version_id IS DISTINCT FROM OLD.version_id) THEN
  RAISE EXCEPTION 'La page et l’auteur d’un avis ne peuvent pas être changés.';
 END IF;
 IF NEW.version_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.new_car_versions WHERE id=NEW.version_id AND car_id=NEW.car_id) THEN RAISE EXCEPTION 'La version ne correspond pas au modèle.'; END IF;
 NEW.body := btrim(NEW.body);
 IF NEW.body ~* '(https?://|www\.|[[:alnum:]-]+\.(com|fr|tn|net|org)([^[:alpha:]]|$))' OR NEW.body ~ '(\+?[0-9][ .()-]*){8,}' THEN RAISE EXCEPTION 'Les liens et numéros de téléphone ne sont pas autorisés dans les avis.'; END IF;
 SELECT display_name,account_type INTO NEW.author_name,NEW.author_type FROM public.profiles WHERE id=NEW.user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Complétez votre profil avant de publier un avis.'; END IF;
 IF TG_OP='INSERT' THEN NEW.created_at:=now(); ELSE NEW.created_at:=OLD.created_at; END IF;
 NEW.updated_at:=now();
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.validate_new_car_review() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER validate_new_car_review BEFORE INSERT OR UPDATE ON public.new_car_reviews FOR EACH ROW EXECUTE FUNCTION public.validate_new_car_review();
CREATE TABLE public.new_car_review_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 review_id uuid NOT NULL REFERENCES public.new_car_reviews(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(review_id,user_id)
);
CREATE INDEX new_car_review_reports_user ON public.new_car_review_reports(user_id);
GRANT SELECT,INSERT,DELETE ON public.new_car_review_reports TO authenticated;
GRANT ALL ON public.new_car_review_reports TO service_role;
ALTER TABLE public.new_car_review_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reporter or admin reads reports" ON public.new_car_review_reports FOR SELECT TO authenticated USING (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Members report other authors" ON public.new_car_review_reports FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()) AND NOT EXISTS(SELECT 1 FROM public.suspended_accounts WHERE user_id=(select auth.uid())) AND EXISTS(SELECT 1 FROM public.new_car_reviews WHERE id=review_id AND user_id<>(select auth.uid())));
CREATE POLICY "Admin dismisses reports" ON public.new_car_review_reports FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE FUNCTION public.new_car_review_summary(_car_id uuid,_version_id uuid DEFAULT NULL) RETURNS TABLE(total bigint,average numeric) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
 SELECT count(*),round(avg(rating),1) FROM public.new_car_reviews WHERE car_id=_car_id AND version_id IS NOT DISTINCT FROM _version_id;
$$;
REVOKE EXECUTE ON FUNCTION public.new_car_review_summary(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.new_car_review_summary(uuid,uuid) TO anon,authenticated,service_role;