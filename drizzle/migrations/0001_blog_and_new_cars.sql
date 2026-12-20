CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.new_cars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 80),
  brand text NOT NULL CHECK (char_length(brand) BETWEEN 2 AND 40),
  model text NOT NULL CHECK (char_length(model) BETWEEN 1 AND 60),
  body_type text NOT NULL CHECK (body_type IN ('citadine','berline','suv','pickup','utilitaire','monospace')),
  fuel text NOT NULL CHECK (fuel IN ('essence','diesel','hybride','electrique','gpl')),
  gearbox text NOT NULL CHECK (gearbox IN ('manuelle','automatique')),
  price_from integer NOT NULL CHECK (price_from > 0 AND price_from < 100000000),
  engine text NOT NULL DEFAULT '' CHECK (char_length(engine) <= 80),
  power_hp integer CHECK (power_hp BETWEEN 1 AND 2000),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 3000),
  image_url text NOT NULL DEFAULT '',
  versions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(versions) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX new_cars_brand_price_idx ON public.new_cars (brand, price_from);
CREATE INDEX new_cars_price_idx ON public.new_cars (price_from, id);
GRANT SELECT ON public.new_cars TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.new_cars TO authenticated;
GRANT ALL ON public.new_cars TO service_role;
ALTER TABLE public.new_cars ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads new cars" ON public.new_cars FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add new cars" ON public.new_cars FOR INSERT TO authenticated WITH CHECK (public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins update new cars" ON public.new_cars FOR UPDATE TO authenticated USING (public.has_role((select auth.uid()), 'admin')) WITH CHECK (public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins delete new cars" ON public.new_cars FOR DELETE TO authenticated USING (public.has_role((select auth.uid()), 'admin'));

CREATE TABLE public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 120),
  title text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 140),
  excerpt text NOT NULL CHECK (char_length(excerpt) BETWEEN 10 AND 300),
  content text NOT NULL CHECK (char_length(content) BETWEEN 20 AND 20000),
  category text NOT NULL CHECK (category IN ('actualites','nouveautes','essais','conseils')),
  cover_url text NOT NULL DEFAULT '',
  author_id uuid,
  published_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX blog_posts_published_idx ON public.blog_posts (published_at DESC, id);
GRANT SELECT ON public.blog_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.blog_posts TO authenticated;
GRANT ALL ON public.blog_posts TO service_role;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads blog posts" ON public.blog_posts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add blog posts" ON public.blog_posts FOR INSERT TO authenticated WITH CHECK (public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins update blog posts" ON public.blog_posts FOR UPDATE TO authenticated USING (public.has_role((select auth.uid()), 'admin')) WITH CHECK (public.has_role((select auth.uid()), 'admin'));
CREATE POLICY "Admins delete blog posts" ON public.blog_posts FOR DELETE TO authenticated USING (public.has_role((select auth.uid()), 'admin'));

INSERT INTO public.new_cars (slug, brand, model, body_type, fuel, gearbox, price_from, engine, power_hp, description, image_url, versions) VALUES
('kia-picanto','Kia','Picanto','citadine','essence','manuelle',53500,'1.0 L',67,'Petite citadine facile à garer et économique, idéale pour la ville. Cinq portes, cinq places et un coffre modulable.','/__l5e/assets-v1/f6ffb968-7801-4f02-b4c6-b78ef373e602/picanto.jpg','[{"name":"1.0 L Style","price":53500},{"name":"1.2 L GT Line BVA","price":61900}]'),
('hyundai-i20','Hyundai','i20','citadine','essence','manuelle',62900,'1.2 L',84,'Citadine polyvalente au style affirmé, avec un habitacle spacieux pour sa catégorie et un équipement complet.','/__l5e/assets-v1/421ff2ac-8206-45cd-8f0b-4eaddaa9cf60/i20.jpg','[{"name":"1.2 L Smart","price":62900},{"name":"1.4 L High Grade BVA","price":72500}]'),
('renault-clio','Renault','Clio','citadine','essence','manuelle',64900,'1.0 TCe',90,'La citadine française de référence : confort de conduite, écran central et aides à la conduite de série sur les finitions hautes.','/__l5e/assets-v1/f2e68b9c-f745-4036-9de1-bb62008b2a65/clio.jpg','[{"name":"1.0 TCe Evolution","price":64900},{"name":"1.0 TCe Techno BVA","price":74900}]'),
('peugeot-208','Peugeot','208','citadine','essence','manuelle',69900,'1.2 PureTech',100,'Design marquant, poste de conduite i-Cockpit et moteurs sobres. Disponible en boîte manuelle ou automatique.','/__l5e/assets-v1/93f1e597-b47c-4b0b-a940-0e8cd1ef67db/p208.jpg','[{"name":"1.2 PureTech Active","price":69900},{"name":"1.2 PureTech Allure EAT8","price":82900}]'),
('citroen-c3','Citroën','C3','citadine','essence','automatique',66500,'1.2 PureTech',83,'Citadine au confort moelleux, position de conduite surélevée et personnalisation des teintes de carrosserie.','/__l5e/assets-v1/344cc8a9-da21-4cbb-9b82-141944484bb9/c3.jpg','[{"name":"1.2 PureTech Feel","price":66500},{"name":"1.2 PureTech Shine EAT6","price":76900}]'),
('volkswagen-golf','Volkswagen','Golf','berline','essence','automatique',119900,'1.4 TSI',150,'La compacte polyvalente : finition soignée, tableau de bord numérique et comportement routier rassurant.','/__l5e/assets-v1/112b36f9-1c46-40af-ae6a-80edcc0f2417/golf.jpg','[{"name":"1.4 TSI Life DSG","price":119900},{"name":"1.4 TSI R-Line DSG","price":139900}]'),
('toyota-hilux','Toyota','Hilux','pickup','diesel','manuelle',139900,'2.4 D-4D',150,'Pick-up robuste pour un usage professionnel ou de loisir, en simple ou double cabine, deux ou quatre roues motrices.','/__l5e/assets-v1/2ea8f421-6d8b-4131-b950-592d7c7f0407/hilux.jpg','[{"name":"2.4 D-4D Simple cabine 4x2","price":139900},{"name":"2.4 D-4D Double cabine 4x4","price":169900}]'),
('mercedes-benz-classe-c','Mercedes-Benz','Classe C','berline','essence','automatique',239000,'1.5 Turbo',204,'Berline premium : grand écran central, sellerie soignée et boîte automatique à neuf rapports.','/__l5e/assets-v1/56684d5d-7e2f-46aa-bcb1-0291216b61e8/classec.jpg','[{"name":"C 200 Avantgarde","price":239000},{"name":"C 200 AMG Line","price":265000}]');

INSERT INTO public.blog_posts (slug, title, excerpt, content, category, cover_url, published_at) VALUES
('bien-acheter-voiture-occasion','Bien acheter une voiture d''occasion : les 7 points à vérifier','Carnet d''entretien, essai sur route, papiers : la liste simple à suivre avant de signer.',$t$Acheter une voiture d'occasion est souvent une bonne affaire, à condition de prendre le temps de bien la regarder. Voici les points à vérifier avant de vous engager.

## Les papiers d'abord

Demandez la carte grise et vérifiez que le nom du vendeur correspond. Consultez le carnet d'entretien et les factures : un historique régulier est le meilleur signe d'une voiture bien suivie.

## L'état général

Faites le tour de la voiture en plein jour. Regardez l'alignement des éléments de carrosserie, les différences de teinte et l'usure des pneus, qui doit être régulière.

## L'essai sur route

Roulez au moins vingt minutes, en ville et sur voie rapide. Écoutez les bruits, testez le freinage, l'embrayage et toutes les vitesses. Vérifiez aussi la climatisation et les commandes électriques.

## Particulier ou garage ?

Un particulier propose souvent un prix plus bas ; un garage apporte en général une révision et une garantie. Sur chaque annonce, le badge indique qui vend.$t$,'conseils','/__l5e/assets-v1/53be3918-2ccc-4ffd-b215-ff8b68ebb84a/hero.jpg', now() - interval '1 day'),
('neuf-ou-occasion-comment-choisir','Neuf ou occasion : comment choisir ?','Budget, garantie, décote : les critères qui comptent vraiment pour trancher.',$t$C'est la première question que l'on se pose au moment de changer de voiture. Il n'y a pas de bonne réponse universelle, mais quelques repères aident à décider.

## Le budget

Une voiture neuve coûte plus cher à l'achat et perd de la valeur dès les premières années. Une occasion récente permet d'accéder à un modèle mieux équipé pour le même prix.

## La tranquillité

Le neuf offre la garantie constructeur et l'assurance de connaître toute l'histoire du véhicule. En occasion, l'achat auprès d'un garage apporte souvent une garantie de quelques mois.

## L'usage

Si vous roulez beaucoup et gardez vos voitures longtemps, le neuf se justifie. Pour un usage urbain ou une seconde voiture, l'occasion est souvent le choix le plus raisonnable.$t$,'conseils','/__l5e/assets-v1/112b36f9-1c46-40af-ae6a-80edcc0f2417/golf.jpg', now() - interval '3 days'),
('citadines-preferees-des-conducteurs','Les citadines, toujours préférées des conducteurs','Compactes, sobres et faciles à garer : pourquoi les petites voitures restent en tête des recherches.',$t$Les citadines restent les voitures les plus recherchées, en neuf comme en occasion. Leur succès tient à quelques qualités simples.

## Faciles à vivre

Un gabarit réduit facilite le stationnement et la circulation en ville. Les modèles récents offrent pourtant cinq vraies places et un coffre suffisant au quotidien.

## Économiques

Petits moteurs essence, consommation contenue et entretien abordable : le coût à l'usage reste maîtrisé.

## Bien équipées

Écran tactile, caméra de recul, aides à la conduite : les équipements autrefois réservés aux grandes berlines sont désormais courants sur les citadines.$t$,'actualites','/__l5e/assets-v1/f2e68b9c-f745-4036-9de1-bb62008b2a65/clio.jpg', now() - interval '6 days');