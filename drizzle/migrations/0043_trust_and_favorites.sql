CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80),
  email text NOT NULL CHECK (char_length(email) BETWEEN 5 AND 200 AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject text NOT NULL CHECK (char_length(btrim(subject)) BETWEEN 2 AND 120),
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 10 AND 3000),
  handled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contact_messages_created_idx ON public.contact_messages (created_at DESC);
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors send contact messages" ON public.contact_messages FOR INSERT TO anon, authenticated
  WITH CHECK (handled = false AND created_at >= now() - interval '1 minute' AND created_at <= now() + interval '1 minute');
CREATE POLICY "Admin reads contact messages" ON public.contact_messages FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin updates contact messages" ON public.contact_messages FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin deletes contact messages" ON public.contact_messages FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.listing_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  reason text NOT NULL CHECK (reason IN ('arnaque','prix','vendu','doublon','contenu','autre')),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, user_id)
);
CREATE INDEX listing_reports_user_idx ON public.listing_reports (user_id);
CREATE INDEX listing_reports_created_idx ON public.listing_reports (created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.listing_reports TO authenticated;
GRANT ALL ON public.listing_reports TO service_role;
ALTER TABLE public.listing_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members report others listings" ON public.listing_reports FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND created_at >= now() - interval '1 minute' AND created_at <= now() + interval '1 minute'
    AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (select auth.uid()))
    AND EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_reports.listing_id AND l.status = 'active' AND l.user_id <> (select auth.uid()))
  );
CREATE POLICY "Reporter or admin reads listing reports" ON public.listing_reports FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin dismisses listing reports" ON public.listing_reports FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.favorites (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);
CREATE INDEX favorites_listing_idx ON public.favorites (listing_id);
CREATE INDEX favorites_user_created_idx ON public.favorites (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own favorites" ON public.favorites FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY "Members add own favorites" ON public.favorites FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Members remove own favorites" ON public.favorites FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));