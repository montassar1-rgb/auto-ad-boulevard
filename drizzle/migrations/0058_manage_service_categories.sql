CREATE TABLE public.service_categories (
  value text PRIMARY KEY,
  label text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT service_categories_value_check CHECK (
    char_length(value) BETWEEN 1 AND 60
    AND value ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  CONSTRAINT service_categories_label_check CHECK (
    char_length(btrim(label)) BETWEEN 2 AND 60
  ),
  CONSTRAINT service_categories_description_check CHECK (
    char_length(description) <= 300
  ),
  CONSTRAINT service_categories_position_check CHECK (
    position BETWEEN 0 AND 999
  )
);

GRANT SELECT ON public.service_categories TO anon, authenticated;
GRANT INSERT, DELETE ON public.service_categories TO authenticated;
GRANT ALL ON public.service_categories TO service_role;

ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service categories are publicly readable"
ON public.service_categories
FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Admins can add service categories"
ON public.service_categories
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete service categories"
ON public.service_categories
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.service_categories (value, label, description, position) VALUES
  ('diagnostic-inspection', 'Diagnostic & Inspection Automobile', 'Identifiez les anomalies de votre véhicule et anticipez les pannes.', 1),
  ('pieces-de-rechange', 'Pièces de rechange', 'Vente de pièces de rechange pour votre voiture.', 2),
  ('import-voiture', 'Import Voiture', 'Faites-vous accompagner pour importer votre voiture en Tunisie.', 3),
  ('lavage-entretien', 'Lavage & Entretien', 'Un nettoyage professionnel adapté à vos besoins.', 4),
  ('carrosserie-peinture', 'Carrosserie & Peinture', 'Réparations de carrosserie et travaux de peinture.', 5),
  ('pneus-jantes', 'Pneus et jantes', 'Réparation et remplacement des pneus et des jantes.', 6),
  ('assurance-leasing', 'Assurance et leasing', 'Assurance et leasing des voitures.', 7),
  ('mecanique-electrique', 'Mécanique & Électrique', 'Réparation mécanique et électrique.', 8),
  ('location-voitures', 'Location de voitures', 'Sociétés de location de voitures.', 9);

ALTER TABLE public.service_listings
  DROP CONSTRAINT service_listings_category_check;

ALTER TABLE public.service_listings
  ADD CONSTRAINT service_listings_category_fkey
  FOREIGN KEY (category)
  REFERENCES public.service_categories(value)
  ON UPDATE CASCADE
  ON DELETE RESTRICT;

CREATE INDEX service_listings_category_idx
ON public.service_listings (category);