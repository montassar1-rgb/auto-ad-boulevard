CREATE TABLE public.blog_categories (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 60),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 60),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  meta_title text NOT NULL DEFAULT '' CHECK (char_length(meta_title) <= 70),
  position integer NOT NULL DEFAULT 0 CHECK (position BETWEEN 0 AND 999),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX blog_categories_name_key ON public.blog_categories (lower(btrim(name)));

GRANT SELECT ON public.blog_categories TO anon, authenticated;
-- The slug is the public address of the category: it is set once and never updated.
GRANT INSERT, DELETE ON public.blog_categories TO authenticated;
GRANT UPDATE (name, description, meta_title, position) ON public.blog_categories TO authenticated;
GRANT ALL ON public.blog_categories TO service_role;

ALTER TABLE public.blog_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads blog categories" ON public.blog_categories
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add blog categories" ON public.blog_categories
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins update blog categories" ON public.blog_categories
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins delete blog categories" ON public.blog_categories
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

INSERT INTO public.blog_categories (slug, name, description, position) VALUES
  ('actualites', 'Actualités', 'L''actualité automobile en Tunisie : marché, prix, réglementation et nouveaux modèles.', 1),
  ('nouveautes', 'Nouveautés', 'Les nouveaux modèles qui arrivent en Tunisie : prix, versions et dates de commercialisation.', 2),
  ('essais', 'Essais', 'Nos essais de voitures neuves et d''occasion : conduite, confort, consommation et avis.', 3),
  ('conseils', 'Conseils', 'Conseils pratiques pour bien acheter, vendre et entretenir votre voiture en Tunisie.', 4);

-- Articles now belong to a category of the managed list instead of a fixed set of four.
ALTER TABLE public.blog_posts DROP CONSTRAINT blog_posts_category_check;
ALTER TABLE public.blog_posts
  ADD CONSTRAINT blog_posts_category_fkey FOREIGN KEY (category)
  REFERENCES public.blog_categories(slug) ON UPDATE CASCADE ON DELETE RESTRICT;
CREATE INDEX blog_posts_category_published_idx ON public.blog_posts (category, published_at DESC);

ALTER TABLE public.blog_posts
  ADD COLUMN meta_title text NOT NULL DEFAULT '' CHECK (char_length(meta_title) <= 70),
  ADD COLUMN meta_description text NOT NULL DEFAULT '' CHECK (char_length(meta_description) <= 160),
  ADD COLUMN cover_alt text NOT NULL DEFAULT '' CHECK (char_length(cover_alt) <= 160),
  ADD COLUMN updated_at timestamptz;
-- Reads on blog_posts are granted column by column (author_id stays private).
GRANT SELECT (meta_title, meta_description, cover_alt, updated_at) ON public.blog_posts TO anon, authenticated;

-- An edited article keeps its public address and records when it last changed.
CREATE FUNCTION public.touch_blog_post() RETURNS trigger
  LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.slug := OLD.slug;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.touch_blog_post() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER touch_blog_post BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.touch_blog_post();