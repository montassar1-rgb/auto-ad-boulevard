ALTER TABLE public.mobile_app_links
 ADD COLUMN facebook_url text NOT NULL DEFAULT '',
 ADD COLUMN instagram_url text NOT NULL DEFAULT '',
 ADD COLUMN tiktok_url text NOT NULL DEFAULT '';
ALTER TABLE public.mobile_app_links
 ADD CONSTRAINT mobile_app_links_facebook_url CHECK (facebook_url = '' OR (length(facebook_url) <= 2000 AND facebook_url ~ '^https://(www\.)?facebook\.com/[^[:space:]]+$')),
 ADD CONSTRAINT mobile_app_links_instagram_url CHECK (instagram_url = '' OR (length(instagram_url) <= 2000 AND instagram_url ~ '^https://(www\.)?instagram\.com/[^[:space:]]+$')),
 ADD CONSTRAINT mobile_app_links_tiktok_url CHECK (tiktok_url = '' OR (length(tiktok_url) <= 2000 AND tiktok_url ~ '^https://(www\.)?tiktok\.com/@[^[:space:]]+$'));
COMMENT ON COLUMN public.mobile_app_links.facebook_url IS 'Public Facebook page managed by the administrator in Applications.';
COMMENT ON COLUMN public.mobile_app_links.instagram_url IS 'Public Instagram profile managed by the administrator in Applications.';
COMMENT ON COLUMN public.mobile_app_links.tiktok_url IS 'Public TikTok profile managed by the administrator in Applications.';