ALTER TABLE public.listings ADD COLUMN delegation text CHECK (delegation IS NULL OR char_length(delegation) BETWEEN 1 AND 80);
CREATE INDEX listings_city_delegation_active_idx ON public.listings (city, delegation) WHERE status = 'active';
DO $migration$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.set_listing_seller()'::regprocedure) INTO definition;
 IF position('NEW.images, NEW.city, NEW.phone' IN definition) = 0 OR position('OLD.images, OLD.city, OLD.phone' IN definition) = 0 THEN
 RAISE EXCEPTION 'Comparaison du contenu des annonces introuvable';
 END IF;
 definition := replace(definition, 'NEW.images, NEW.city, NEW.phone', 'NEW.images, NEW.city, NEW.delegation, NEW.phone');
 definition := replace(definition, 'OLD.images, OLD.city, OLD.phone', 'OLD.images, OLD.city, OLD.delegation, OLD.phone');
 EXECUTE definition;
END;
$migration$;