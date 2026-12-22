CREATE TABLE public.mobile_app_links (
 id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
 android_url text NOT NULL DEFAULT '',
 ios_url text NOT NULL DEFAULT '',
 CONSTRAINT mobile_app_android_url CHECK (android_url = '' OR android_url ~ '^https://play\.google\.com/store/apps/details\?[^[:space:]]+$'),
 CONSTRAINT mobile_app_ios_url CHECK (ios_url = '' OR ios_url ~ '^https://apps\.apple\.com/[^[:space:]]+/id[0-9]+([^[:space:]]*)?$')
);
GRANT SELECT ON public.mobile_app_links TO anon, authenticated;
GRANT UPDATE ON public.mobile_app_links TO authenticated;
GRANT ALL ON public.mobile_app_links TO service_role;
ALTER TABLE public.mobile_app_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY mobile_app_links_read ON public.mobile_app_links FOR SELECT TO anon, authenticated USING (id = true);
CREATE POLICY mobile_app_links_admin_update ON public.mobile_app_links FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.mobile_app_links (id) VALUES (true);