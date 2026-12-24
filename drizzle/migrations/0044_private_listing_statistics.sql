CREATE TABLE public.listing_statistics (
 listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
 views bigint NOT NULL DEFAULT 0 CHECK (views >= 0),
 phone_clicks bigint NOT NULL DEFAULT 0 CHECK (phone_clicks >= 0),
 message_clicks bigint NOT NULL DEFAULT 0 CHECK (message_clicks >= 0)
);
GRANT SELECT ON public.listing_statistics TO authenticated;
GRANT ALL ON public.listing_statistics TO service_role;
ALTER TABLE public.listing_statistics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sellers read own statistics" ON public.listing_statistics FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id AND l.user_id = auth.uid()));
CREATE FUNCTION public.record_listing_interaction(_listing_id uuid, _kind text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.listings;
BEGIN
 IF _kind IS NULL OR _kind NOT IN ('view','phone','message') THEN RETURN; END IF;
 SELECT * INTO l FROM public.listings WHERE id = _listing_id AND status = 'active';
 IF NOT FOUND OR l.user_id = auth.uid() THEN RETURN; END IF;
 IF EXISTS (SELECT 1 FROM public.suspended_accounts WHERE user_id = l.user_id OR user_id = auth.uid()) THEN RETURN; END IF;
 IF _kind = 'phone' AND (NOT l.phone_visible OR l.phone = '') THEN RETURN; END IF;
 INSERT INTO public.listing_statistics(listing_id,views,phone_clicks,message_clicks)
 VALUES (_listing_id, CASE WHEN _kind='view' THEN 1 ELSE 0 END, CASE WHEN _kind='phone' THEN 1 ELSE 0 END, CASE WHEN _kind='message' THEN 1 ELSE 0 END)
 ON CONFLICT (listing_id) DO UPDATE SET views = listing_statistics.views + EXCLUDED.views, phone_clicks = listing_statistics.phone_clicks + EXCLUDED.phone_clicks, message_clicks = listing_statistics.message_clicks + EXCLUDED.message_clicks;
END $$;
REVOKE ALL ON FUNCTION public.record_listing_interaction(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_listing_interaction(uuid,text) TO anon, authenticated;