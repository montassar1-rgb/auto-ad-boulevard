CREATE TABLE public.saved_searches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
 criteria jsonb NOT NULL CHECK (jsonb_typeof(criteria) = 'object' AND octet_length(criteria::text) <= 4000),
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT saved_searches_unique UNIQUE(user_id, criteria)
);
CREATE INDEX saved_searches_user_created_idx ON public.saved_searches(user_id, created_at DESC, id);
GRANT SELECT, INSERT, DELETE ON public.saved_searches TO authenticated;
GRANT ALL ON public.saved_searches TO service_role;
ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_searches_read ON public.saved_searches FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY saved_searches_insert ON public.saved_searches FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY saved_searches_delete ON public.saved_searches FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.validate_saved_search() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE item record;
BEGIN
 FOR item IN SELECT key, value FROM jsonb_each(NEW.criteria) LOOP
 IF item.key NOT IN ('q','marque','vendeur','carburant','prixMin','prixMax','boite','anneeMin','anneeMax','kmMin','kmMax','modele','couleur','carrosserie','cylindreeMin','cylindreeMax','puissanceMin','puissanceMax','ville','delegation','batterie','recharge_ac','recharge_dc') THEN RAISE EXCEPTION 'Critère non autorisé'; END IF;
 IF item.key IN ('prixMin','prixMax','anneeMin','anneeMax','kmMin','kmMax','cylindreeMin','cylindreeMax','puissanceMin','puissanceMax') THEN
 IF jsonb_typeof(item.value) <> 'number' THEN RAISE EXCEPTION 'Valeur numérique requise'; END IF;
 IF (item.value::text)::numeric <= 0 OR (item.value::text)::numeric > 1000000000 THEN RAISE EXCEPTION 'Valeur numérique invalide'; END IF;
 ELSE
 IF jsonb_typeof(item.value) <> 'string' OR char_length(item.value #>> '{}') > 120 THEN RAISE EXCEPTION 'Texte invalide'; END IF;
 END IF;
 END LOOP;
 NEW.name := btrim(NEW.name);
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.validate_saved_search() FROM public, anon, authenticated;
CREATE TRIGGER validate_saved_search BEFORE INSERT ON public.saved_searches FOR EACH ROW EXECUTE FUNCTION public.validate_saved_search();