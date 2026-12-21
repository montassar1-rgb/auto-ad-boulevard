ALTER TABLE public.new_cars DROP CONSTRAINT new_cars_body_type_check;
ALTER TABLE public.new_cars ADD CONSTRAINT new_cars_body_type_check CHECK (body_type IN ('citadine','compact','berline','suv','pickup','utilitaire','monospace'));
ALTER TABLE public.listings DROP CONSTRAINT listings_body_type_valid;
ALTER TABLE public.listings ADD CONSTRAINT listings_body_type_valid CHECK (body_type IS NULL OR body_type IN ('citadine','compact','berline','suv','break','coupe','cabriolet','monospace','utilitaire','pick-up','autre'));