
CREATE TABLE public.part_categories (
  value text PRIMARY KEY CHECK (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text NOT NULL CHECK (char_length(btrim(label)) BETWEEN 2 AND 80),
  parent text REFERENCES public.part_categories(value) ON UPDATE CASCADE ON DELETE RESTRICT,
  position integer NOT NULL DEFAULT 0
);
CREATE INDEX part_categories_parent_idx ON public.part_categories (parent, position);
GRANT SELECT ON public.part_categories TO anon, authenticated;
GRANT ALL ON public.part_categories TO service_role;
ALTER TABLE public.part_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads part categories" ON public.part_categories FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.part_categories (value,label,parent,position) VALUES
('filtres','Filtres',NULL,1),
('freinage','Freinage',NULL,2),
('courroie-tendeur-et-chaine','Courroie, tendeur et chaine',NULL,3),
('allumage','Allumage',NULL,4),
('suspension','Suspension',NULL,5),
('direction-et-trains-roulants','Direction et Trains roulants',NULL,6),
('embrayage','Embrayage',NULL,7),
('moteur','Moteur',NULL,8),
('eclairage','Eclairage',NULL,9),
('demarrage-electrique','Démarrage électrique',NULL,10),
('capteurs-et-sondes','Capteurs et sondes',NULL,11),
('carosserie','Carosserie',NULL,12),
('refroidissement-moteur','Refroidissement moteur',NULL,13),
('cardan-et-transmission','Cardan et Transmission',NULL,14),
('climatisation','Climatisation',NULL,15),
('lubrifiant','Lubrifiant',NULL,16),
('interieur-et-confort','Interieur et confort',NULL,17);
INSERT INTO public.part_categories (value,label,parent,position) VALUES
('filtre-a-huile','Filtre à huile','filtres',1),
('filtre-a-air','Filtre à air','filtres',2),
('filtre-a-carburant','Filtre à carburant','filtres',3),
('filtre-hydraulique-boite-automatique','Filtre hydraulique, boîte automatique','filtres',4),
('filtre-habitacle','Filtre habitacle','filtres',5),
('etrier-de-frein','Étrier de frein','freinage',1),
('disque-de-frein','Disque de frein','freinage',2),
('flexible-de-frein','Flexible de frein','freinage',3),
('tambour-de-frein','Tambour de frein','freinage',4),
('cable-frein-a-main','Cable frein à main','freinage',5),
('maitre-cylindre-de-frein','Maître-cylindre de frein','freinage',6),
('cylindre-de-roue','Cylindre de roue','freinage',7),
('machoire-de-frein','Mâchoire de frein','freinage',8),
('kit-de-plaquettes-de-frein','Kit de plaquettes de frein','freinage',9),
('capteur-abs','Capteur ABS','freinage',10),
('indicateur-d-usure-plaquette-de-freins','Indicateur d''usure,plaquette de freins','freinage',11),
('courroie','Courroie','courroie-tendeur-et-chaine',1),
('courroie-de-distribution','Courroie de distribution','courroie-tendeur-et-chaine',2),
('kit-de-distribution','Kit de distribution','courroie-tendeur-et-chaine',3),
('poulie-tendeur-courroie-de-distribution','Poulie-Tendeur, Courroie De Distribution','courroie-tendeur-et-chaine',4),
('tendeur-courroie','Tendeur courroie','courroie-tendeur-et-chaine',5),
('tendeur-chaine-de-distribution','Tendeur, chaîne de distribution','courroie-tendeur-et-chaine',6),
('glissiere-chaine-distribution','Glissiere chaine distribution','courroie-tendeur-et-chaine',7),
('chaine-de-distribution','Chaîne de distribution','courroie-tendeur-et-chaine',8),
('poulie-vilebrequin','Poulie, vilebrequin','courroie-tendeur-et-chaine',9),
('poulies','Poulies','courroie-tendeur-et-chaine',10),
('bougie-de-prechauffage','Bougie de préchauffage','allumage',1),
('bougie-d-allumage','Bougie d''allumage','allumage',2),
('bobine-d-allumage','Bobine d''allumage','allumage',3),
('fiche-bobine-d-allumage','Fiche, bobine d''allumage','allumage',4),
('ressort-de-suspension','Ressort de suspension','suspension',1),
('compresseur-systeme-d-air-comprime','Compresseur, système d''air comprimé','suspension',2),
('amortisseur','Amortisseur','suspension',3),
('coupelle-de-suspension','Coupelle de suspension','suspension',4),
('butee-elastique','Butée élastique','suspension',5),
('rotule-de-direction-interieure-barre-de-connexion','Rotule de direction intérieure, barre de connexion','direction-et-trains-roulants',1),
('soufflet-direction','Soufflet direction','direction-et-trains-roulants',2),
('silent-bloc','Silent-bloc','direction-et-trains-roulants',3),
('bras-et-triangle-suspension','Bras et Triangle suspension','direction-et-trains-roulants',4),
('barre-de-connexion','Barre de connexion','direction-et-trains-roulants',5),
('cremaillere-de-direction','Crémaillère de direction','direction-et-trains-roulants',6),
('boitier-direction','Boitier direction','direction-et-trains-roulants',7),
('moyeu-de-roue','Moyeu de roue','direction-et-trains-roulants',8),
('kit-de-roulements-de-roue','Kit de roulements de roue','direction-et-trains-roulants',9),
('fusee-d-essieu-suspension-de-roue','Fusée d''essieu, suspension de roue','direction-et-trains-roulants',10),
('silent-bloc-barre-stabilisatrice','Silent-bloc barre stabilisatrice','direction-et-trains-roulants',11),
('rotule-de-direction','Rotule de direction','direction-et-trains-roulants',12),
('rotule-de-suspension','Rotule de suspension','direction-et-trains-roulants',13),
('bielette-suspension','Bielette suspension','direction-et-trains-roulants',14),
('butee-embrayage','Butée embrayage','embrayage',1),
('cylindre-emetteur-embrayage','Cylindre émetteur, embrayage','embrayage',2),
('mecanisme-d-embrayage','Mécanisme d''embrayage','embrayage',3),
('disque-d-embrayage','Disque d''embrayage','embrayage',4),
('tirette-a-cable-commande-d-embrayage','Tirette à câble, commande d''embrayage','embrayage',5),
('kit-d-embrayage','Kit d''embrayage','embrayage',6),
('volant-moteur','Volant moteur','embrayage',7),
('cylindre-recepteur-embrayage','Cylindre récepteur, embrayage','embrayage',8),
('fourchette-embrayage','Fourchette embrayage','embrayage',9),
('pompe-hydraulique-direction','Pompe hydraulique, direction','moteur',1),
('joint-d-etancheite-carter-d-huile','Joint d''étanchéité, carter d''huile','moteur',2),
('corps-papillon','Corps papillon','moteur',3),
('joint-culasse','Joint culasse','moteur',4),
('joint-de-cache-culbuteurs','Joint de cache culbuteurs','moteur',5),
('pompe-a-carburant','Pompe à carburant','moteur',6),
('carter-d-huile','Carter d''huile','moteur',7),
('pompe-a-huile','Pompe à huile','moteur',8),
('cable-accelerateur','Cable accelerateur','moteur',9),
('couvercle-de-culasse','Couvercle de culasse','moteur',10),
('vanne-egr','Vanne EGR','moteur',11),
('pompe-a-eau','Pompe à eau','moteur',12),
('durite-d-air','Durite d''air','moteur',13),
('turbo','Turbo','moteur',14),
('support-moteur','Support moteur','moteur',15),
('soupape-degazage-du-carter-renifleur','Soupape, dégazage du carter (renifleur)','moteur',16),
('support-boite-vitesse','Support boite vitesse','moteur',17),
('pochette-joint','Pochette joint','moteur',18),
('feu-clignotant','Feu clignotant','eclairage',1),
('phare-avant','Phare avant','eclairage',2),
('antibrouillard','Antibrouillard','eclairage',3),
('feu-arriere','Feu arrière','eclairage',4),
('demarreur','Démarreur','demarrage-electrique',1),
('alternateur','Alternateur','demarrage-electrique',2),
('poulie-roue-libre-alternateur','Poulie roue libre, alternateur','demarrage-electrique',3),
('sonde-de-temperature-liquide-de-refroidissement','Sonde de température, liquide de refroidissement','capteurs-et-sondes',1),
('capteur-vilebrequin','Capteur vilebrequin','capteurs-et-sondes',2),
('sonde-lambda','Sonde lambda','capteurs-et-sondes',3),
('debitmetre-de-masse-d-air','Débitmètre de masse d''air','capteurs-et-sondes',4),
('capteur-temperature-des-gaz','Capteur, température des gaz','capteurs-et-sondes',5),
('capteur-arbre-a-cames','Capteur arbre à cames','capteurs-et-sondes',6),
('capteur-pression-du-tuyau-d-admission','Capteur, pression du tuyau d''admission','capteurs-et-sondes',7),
('balai-d-essuie-glace','Balai d''essuie-glace','carosserie',1),
('tringlerie-d-essuie-glace','Tringlerie d''essuie-glace','carosserie',2),
('pompe-d-eau-de-nettoyage-nettoyage-des-vitres','Pompe d''eau de nettoyage, nettoyage des vitres','carosserie',3),
('serrure-de-porte','Serrure de porte','carosserie',4),
('poignee-de-porte','Poignée de porte','carosserie',5),
('leve-vitre','Lève-vitre','carosserie',6),
('capteur-aide-au-stationnement','Capteur, aide au stationnement','carosserie',7),
('verin','Vérin','carosserie',8),
('bouchon-radiateur-vase-d-eau','Bouchon radiateur / Vase d''eau','refroidissement-moteur',1),
('thermostat-d-eau','Thermostat d''eau','refroidissement-moteur',2),
('vase-d-expansion-liquide-de-refroidissement','Vase d''expansion, liquide de refroidissement','refroidissement-moteur',3),
('intercooler-echangeur','Intercooler, échangeur','refroidissement-moteur',4),
('radiateur-d-huile','Radiateur d''huile','refroidissement-moteur',5),
('radiateur-refroidissement-du-moteur','Radiateur, refroidissement du moteur','refroidissement-moteur',6),
('durite-de-radiateur','Durite de radiateur','refroidissement-moteur',7),
('ventilateur-refroidissement-du-moteur','Ventilateur, refroidissement du moteur','refroidissement-moteur',8),
('embrayage-ventilateur-de-radiateur','Embrayage, ventilateur de radiateur','refroidissement-moteur',9),
('tuyauterie-du-refrigerant','Tuyauterie du réfrigérant','refroidissement-moteur',10),
('pipette-d-eau','Pipette d''eau','refroidissement-moteur',11),
('durite-turbo','Durite turbo','refroidissement-moteur',12),
('durite-chauffage','Durite chauffage','refroidissement-moteur',13),
('tete-cardan','Tête cardan','cardan-et-transmission',1),
('cardan','Cardan','cardan-et-transmission',2),
('soufflet-arbre-de-commande','Soufflet, arbre de commande','cardan-et-transmission',3),
('roulement-central','Roulement central','cardan-et-transmission',4),
('joint-arbre-de-transmission','Joint, arbre de transmission','cardan-et-transmission',5),
('cable-vitesse','Cable vitesse','cardan-et-transmission',6),
('arbre-de-transmission-entrainement-essieux','Arbre de transmission, entraînement essieux','cardan-et-transmission',7),
('compresseur-climatisation','Compresseur, climatisation','climatisation',1),
('radiateur-climatisation','Radiateur climatisation','climatisation',2),
('radiateur-chauffage','Radiateur chauffage','climatisation',3),
('evaporateur-climatisation','Evaporateur climatisation','climatisation',4),
('pressostat-climatisation','Pressostat, climatisation','climatisation',5),
('conduite-a-haute-pression-climatisation','Conduite à haute pression, climatisation','climatisation',6),
('pulseur-d-air-habitacle','Pulseur d''air habitacle','climatisation',7),
('resistance-pulseur-d-air-habitacle','Résistance, pulseur d''air habitacle','climatisation',8),
('huile-pour-boite-automatique','Huile pour boîte automatique','lubrifiant',1),
('huile-moteur','Huile moteur','lubrifiant',2),
('huile-pour-boite-de-vitesses-et-pont','Huile pour boîte de vitesses et pont','lubrifiant',3),
('huile-pour-direction-assistee','Huile pour direction assistée','lubrifiant',4),
('antigel','Antigel','lubrifiant',5),
('huile-boite-de-vitesses-a-variation-continue-cvt','Huile, boîte de vitesses à variation continue (CVT)','lubrifiant',6),
('pedale-d-accelerateur','Pédale d''accélérateur','interieur-et-confort',1),
('commutateur-de-colonne-de-direction','Commutateur de colonne de direction','interieur-et-confort',2),
('interrupteur-leve-vitre','Interrupteur, lève-vitre','interieur-et-confort',3),
('bague-spirale','Bague Spirale','interieur-et-confort',4);

CREATE TABLE public.part_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_name text NOT NULL DEFAULT '',
  seller_type text NOT NULL DEFAULT 'particulier' CHECK (seller_type IN ('particulier','professionnel')),
  category text NOT NULL REFERENCES public.part_categories(value) ON UPDATE CASCADE ON DELETE RESTRICT,
  subcategory text NOT NULL REFERENCES public.part_categories(value) ON UPDATE CASCADE ON DELETE RESTRICT,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 120),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 10 AND 4000),
  condition text NOT NULL CHECK (condition IN ('neuf','occasion')),
  reference text NOT NULL DEFAULT '' CHECK (char_length(reference) <= 60),
  brand text NOT NULL DEFAULT '' CHECK (char_length(brand) <= 60),
  model text NOT NULL DEFAULT '' CHECK (char_length(model) <= 60),
  year integer CHECK (year IS NULL OR year BETWEEN 1950 AND 2100),
  vin text NOT NULL DEFAULT '' CHECK (vin = '' OR vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  price integer CHECK (price IS NULL OR price BETWEEN 1 AND 100000000),
  city text NOT NULL CHECK (city IN ('Ariana','Béja','Ben Arous','Bizerte','Gabès','Gafsa','Jendouba','Kairouan','Kasserine','Kébili','Le Kef','Mahdia','La Manouba','Médenine','Monastir','Nabeul','Sfax','Sidi Bouzid','Siliana','Sousse','Tataouine','Tozeur','Tunis','Zaghouan')),
  delegation text CHECK (delegation IS NULL OR char_length(delegation) BETWEEN 1 AND 80),
  phone text NOT NULL CHECK (phone ~ '^\+?[0-9 ]{8,20}$'),
  images text[] NOT NULL DEFAULT '{}' CHECK (cardinality(images) <= 6),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','rejected','suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX part_listings_public_idx ON public.part_listings (status, category, subcategory, created_at DESC);
CREATE INDEX part_listings_user_idx ON public.part_listings (user_id, created_at DESC);
CREATE INDEX part_listings_subcategory_idx ON public.part_listings (subcategory);
CREATE INDEX part_listings_category_idx ON public.part_listings (category);
CREATE INDEX part_listings_vin_idx ON public.part_listings (vin text_pattern_ops) WHERE vin <> '';
CREATE INDEX part_listings_vehicle_idx ON public.part_listings (brand, model) WHERE brand <> '';
GRANT SELECT ON public.part_listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.part_listings TO authenticated;
GRANT ALL ON public.part_listings TO service_role;
ALTER TABLE public.part_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads active parts" ON public.part_listings FOR SELECT TO anon USING (status = 'active');
CREATE POLICY "Signed-in reads active or own parts" ON public.part_listings FOR SELECT TO authenticated
  USING (status = 'active' OR user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Members create own parts" ON public.part_listings FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Members update own parts" ON public.part_listings FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Members delete own parts" ON public.part_listings FOR DELETE TO authenticated
  USING ((user_id = (SELECT auth.uid()) AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE FUNCTION public.set_part_listing_seller() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE
  p public.profiles%ROWTYPE;
  is_admin boolean;
  is_suspended boolean;
  content_changed boolean;
BEGIN
  IF NEW.delegation = '' THEN NEW.delegation := NULL; END IF;
  NEW.vin := upper(btrim(NEW.vin));
  NEW.reference := btrim(NEW.reference);
  IF NOT EXISTS (SELECT 1 FROM public.part_categories c WHERE c.value = NEW.subcategory AND c.parent = NEW.category) THEN
    RAISE EXCEPTION 'Sous-catégorie invalide' USING ERRCODE = '22023';
  END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  is_admin := public.has_role(auth.uid(), 'admin');
  IF TG_OP = 'UPDATE' THEN
    NEW.created_at := OLD.created_at; NEW.user_id := OLD.user_id;
  ELSE
    NEW.user_id := auth.uid(); NEW.created_at := now();
  END IF;
  -- The seller's name and type come from the author's profile, never from the client.
  SELECT * INTO p FROM public.profiles WHERE id = NEW.user_id;
  IF FOUND THEN
    NEW.seller_name := p.display_name;
    NEW.seller_type := CASE WHEN p.account_type IN ('garage','service_pro','export') THEN 'professionnel' ELSE 'particulier' END;
  ELSIF TG_OP = 'INSERT' THEN RAISE EXCEPTION 'Profil requis pour publier une annonce de pièce';
  ELSE
    NEW.seller_name := OLD.seller_name; NEW.seller_type := OLD.seller_type;
  END IF;
  IF is_admin THEN
    IF TG_OP = 'INSERT' THEN NEW.status := 'active';
    ELSIF NEW.status = 'active'
      AND EXISTS (SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = NEW.user_id) THEN
      NEW.status := 'suspended';
    END IF;
    RETURN NEW;
  END IF;
  is_suspended := EXISTS (SELECT 1 FROM public.suspended_accounts WHERE user_id = auth.uid());
  IF TG_OP = 'INSERT' THEN
    IF is_suspended THEN RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501'; END IF;
    -- A professional car seller lists only once the administrator has approved the account.
    IF p.account_type IN ('garage','export')
      AND NOT EXISTS (SELECT 1 FROM public.approved_professionals a WHERE a.user_id = auth.uid()) THEN
      RAISE EXCEPTION 'Compte professionnel en attente de validation' USING ERRCODE = '42501';
    END IF;
    NEW.status := 'pending'; RETURN NEW;
  END IF;
  content_changed := (NEW.category, NEW.subcategory, NEW.title, NEW.description, NEW.condition, NEW.reference, NEW.brand, NEW.model, NEW.year, NEW.vin, NEW.price, NEW.city, NEW.delegation, NEW.phone, NEW.images)
    IS DISTINCT FROM
    (OLD.category, OLD.subcategory, OLD.title, OLD.description, OLD.condition, OLD.reference, OLD.brand, OLD.model, OLD.year, OLD.vin, OLD.price, OLD.city, OLD.delegation, OLD.phone, OLD.images);
  IF is_suspended AND (content_changed OR NEW.status IS DISTINCT FROM OLD.status) THEN
    RAISE EXCEPTION 'Compte suspendu' USING ERRCODE = '42501';
  END IF;
  IF content_changed THEN NEW.status := 'pending';
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Seul l''administrateur peut valider une annonce' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$fn$;
REVOKE EXECUTE ON FUNCTION public.set_part_listing_seller() FROM public, anon, authenticated;
CREATE TRIGGER set_part_listing_seller BEFORE INSERT OR UPDATE ON public.part_listings
  FOR EACH ROW EXECUTE FUNCTION public.set_part_listing_seller();
CREATE TRIGGER zz_enforce_owned_listing_photos BEFORE INSERT OR UPDATE ON public.part_listings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_owned_listing_photos();

CREATE FUNCTION public.sync_part_listing_seller() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $fn$
BEGIN
  UPDATE public.part_listings
     SET seller_name = NEW.display_name,
         seller_type = CASE WHEN NEW.account_type IN ('garage','service_pro','export') THEN 'professionnel' ELSE 'particulier' END
   WHERE user_id = NEW.id;
  RETURN NEW;
END;
$fn$;
CREATE TRIGGER profiles_sync_part_listing_seller AFTER UPDATE OF display_name, account_type ON public.profiles
  FOR EACH ROW WHEN (OLD.display_name IS DISTINCT FROM NEW.display_name OR OLD.account_type IS DISTINCT FROM NEW.account_type)
  EXECUTE FUNCTION public.sync_part_listing_seller();

CREATE OR REPLACE FUNCTION public.apply_account_suspension() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $fn$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.listings SET status = 'suspended' WHERE user_id = NEW.user_id AND status = 'active';
    UPDATE public.service_listings SET status = 'suspended' WHERE user_id = NEW.user_id AND status = 'active';
    UPDATE public.part_listings SET status = 'suspended' WHERE user_id = NEW.user_id AND status = 'active';
    RETURN NEW;
  END IF;
  UPDATE public.listings SET status = 'active' WHERE user_id = OLD.user_id AND status = 'suspended';
  UPDATE public.service_listings SET status = 'active' WHERE user_id = OLD.user_id AND status = 'suspended';
  UPDATE public.part_listings SET status = 'active' WHERE user_id = OLD.user_id AND status = 'suspended';
  RETURN OLD;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.admin_delete_account_data(_user_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
BEGIN
  -- Read the role table directly: has_role is false for a suspended administrator.
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin') THEN
    RAISE EXCEPTION 'Un compte administrateur ne peut pas être supprimé' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.listings WHERE user_id = _user_id;
  DELETE FROM public.service_listings WHERE user_id = _user_id;
  DELETE FROM public.part_listings WHERE user_id = _user_id;
  DELETE FROM public.favorites WHERE user_id = _user_id;
  DELETE FROM public.listing_reports WHERE user_id = _user_id;
  DELETE FROM public.listing_promotion_requests WHERE user_id = _user_id;
  DELETE FROM public.saved_searches WHERE user_id = _user_id;
  UPDATE public.blog_posts SET author_id = NULL WHERE author_id = _user_id;
END;
$fn$;
