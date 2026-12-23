CREATE TABLE public.search_alerts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 saved_search_id uuid NOT NULL REFERENCES public.saved_searches(id) ON DELETE CASCADE,
 listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 read_at timestamptz,
 UNIQUE(saved_search_id, listing_id)
);
CREATE INDEX search_alerts_listing_idx ON public.search_alerts(listing_id);
CREATE INDEX search_alerts_search_created_idx ON public.search_alerts(saved_search_id, created_at DESC, id);
GRANT SELECT ON public.search_alerts TO authenticated;
GRANT UPDATE(read_at) ON public.search_alerts TO authenticated;
GRANT ALL ON public.search_alerts TO service_role;
ALTER TABLE public.search_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY search_alerts_read ON public.search_alerts FOR SELECT TO authenticated USING (
 saved_search_id IN (SELECT id FROM public.saved_searches WHERE user_id = (select auth.uid()))
 AND listing_id IN (SELECT id FROM public.listings WHERE status = 'active' AND seller_type <> 'export')
);
CREATE POLICY search_alerts_mark_read ON public.search_alerts FOR UPDATE TO authenticated USING (
 saved_search_id IN (SELECT id FROM public.saved_searches WHERE user_id = (select auth.uid()))
) WITH CHECK (saved_search_id IN (SELECT id FROM public.saved_searches WHERE user_id = (select auth.uid())));
CREATE FUNCTION public.prepare_saved_search() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext(NEW.user_id::text));
 IF (SELECT count(*) FROM public.saved_searches WHERE user_id = NEW.user_id) >= 50 THEN RAISE EXCEPTION 'Limite de 50 recherches enregistrées atteinte'; END IF;
 NEW.created_at := now();
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.prepare_saved_search() FROM public, anon, authenticated;
CREATE TRIGGER prepare_saved_search BEFORE INSERT ON public.saved_searches FOR EACH ROW EXECUTE FUNCTION public.prepare_saved_search();
CREATE FUNCTION public.listing_matches_saved_search(l public.listings, c jsonb) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE pair text[]; v text; number_value numeric; term text;
BEGIN
 IF l.status <> 'active' OR l.seller_type = 'export' THEN RETURN false; END IF;
 FOREACH pair SLICE 1 IN ARRAY ARRAY[['marque','brand'],['vendeur','seller_type'],['carburant','fuel'],['boite','gearbox'],['couleur','color'],['carrosserie','body_type'],['delegation','delegation']] LOOP
 IF c ? pair[1] AND (to_jsonb(l)->>pair[2]) IS DISTINCT FROM c->>pair[1] THEN RETURN false; END IF;
 END LOOP;
 FOREACH pair SLICE 1 IN ARRAY ARRAY[['modele','model'],['ville','city']] LOOP
 IF c ? pair[1] AND NOT coalesce((to_jsonb(l)->>pair[2]) ILIKE replace(replace(c->>pair[1], '%', ''), '_', ''),false) THEN RETURN false; END IF;
 END LOOP;
 FOREACH pair SLICE 1 IN ARRAY ARRAY[['prixMin','price'],['anneeMin','year'],['kmMin','mileage'],['cylindreeMin','engine_cc'],['puissanceMin','fiscal_hp']] LOOP
 IF c ? pair[1] THEN
 number_value := (to_jsonb(l)->>pair[2])::numeric;
 IF number_value IS NULL OR number_value < (c->>pair[1])::numeric THEN RETURN false; END IF;
 END IF;
 END LOOP;
 FOREACH pair SLICE 1 IN ARRAY ARRAY[['prixMax','price'],['anneeMax','year'],['kmMax','mileage'],['cylindreeMax','engine_cc'],['puissanceMax','fiscal_hp']] LOOP
 IF c ? pair[1] THEN
 number_value := (to_jsonb(l)->>pair[2])::numeric;
 IF number_value IS NULL OR number_value > (c->>pair[1])::numeric THEN RETURN false; END IF;
 END IF;
 END LOOP;
 IF l.fuel = 'electrique' THEN
 FOREACH pair SLICE 1 IN ARRAY ARRAY[['batterie','battery'],['recharge_ac','recharge_ac'],['recharge_dc','recharge_dc']] LOOP
 IF c ? pair[1] THEN
 v := replace(replace(replace(c->>pair[1], E'\\', E'\\\\'), '%', E'\\%'), '_', E'\\_');
 IF NOT coalesce((to_jsonb(l)->>pair[2]) ILIKE '%' || v || '%',false) THEN RETURN false; END IF;
 END IF;
 END LOOP;
 END IF;
 IF c ? 'q' THEN
 term := btrim(regexp_replace(c->>'q', '[^[:alnum:] -]', ' ', 'g'));
 IF term <> '' AND NOT (coalesce(l.title,'') ILIKE '%'||term||'%' OR coalesce(l.brand,'') ILIKE '%'||term||'%' OR coalesce(l.model,'') ILIKE '%'||term||'%' OR coalesce(l.city,'') ILIKE '%'||term||'%') THEN RETURN false; END IF;
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.listing_matches_saved_search(public.listings,jsonb) FROM public, anon, authenticated;
CREATE FUNCTION public.notify_saved_searches() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.status <> 'active' OR NEW.seller_type = 'export' THEN RETURN NEW; END IF;
 IF TG_OP = 'UPDATE' THEN IF OLD.status = 'active' THEN RETURN NEW; END IF; END IF;
 INSERT INTO public.search_alerts(saved_search_id, listing_id)
 SELECT s.id, NEW.id FROM public.saved_searches s
 WHERE s.user_id <> NEW.user_id AND s.created_at <= now()
 AND public.listing_matches_saved_search(NEW, s.criteria)
 ON CONFLICT(saved_search_id, listing_id) DO NOTHING;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_saved_searches() FROM public, anon, authenticated;
CREATE TRIGGER notify_saved_searches AFTER INSERT OR UPDATE OF status ON public.listings FOR EACH ROW EXECUTE FUNCTION public.notify_saved_searches();