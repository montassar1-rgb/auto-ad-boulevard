ALTER TABLE public.listings
  ADD COLUMN ref bigint GENERATED ALWAYS AS IDENTITY (START WITH 1001);
ALTER TABLE public.listings ADD CONSTRAINT listings_ref_key UNIQUE (ref);
COMMENT ON COLUMN public.listings.ref IS 'Short public number used at the end of a listing address; assigned by the database, never by the client.';