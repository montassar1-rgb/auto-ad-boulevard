DROP POLICY "Anyone reads blog posts" ON public.blog_posts;

CREATE POLICY "Visitors read published blog posts" ON public.blog_posts
  FOR SELECT TO anon
  USING (published_at <= now());

CREATE POLICY "Members read published blog posts" ON public.blog_posts
  FOR SELECT TO authenticated
  USING (published_at <= now() OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

REVOKE SELECT ON public.blog_posts FROM anon, authenticated;
GRANT SELECT (id, slug, title, excerpt, content, category, cover_url, published_at)
  ON public.blog_posts TO anon, authenticated;