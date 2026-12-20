CREATE TABLE public.new_car_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id uuid NOT NULL REFERENCES public.new_cars(id) ON DELETE CASCADE,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  price integer NOT NULL CHECK (price > 0),
  specs jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(specs) = 'object'),
  equipment jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(equipment) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (car_id, slug)
);

GRANT SELECT ON public.new_car_versions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.new_car_versions TO authenticated;
GRANT ALL ON public.new_car_versions TO service_role;

ALTER TABLE public.new_car_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read new car versions" ON public.new_car_versions
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add new car versions" ON public.new_car_versions
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can edit new car versions" ON public.new_car_versions
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete new car versions" ON public.new_car_versions
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Carry over the versions that were stored on each car.
INSERT INTO public.new_car_versions (car_id, slug, name, price)
SELECT c.id,
       lower(trim(both '-' from regexp_replace(v->>'name', '[^a-zA-Z0-9]+', '-', 'g'))),
       v->>'name',
       (v->>'price')::integer
FROM public.new_cars c, jsonb_array_elements(c.versions) AS v
WHERE jsonb_typeof(c.versions) = 'array'
  AND v->>'name' IS NOT NULL
  AND (v->>'price') ~ '^[1-9][0-9]{0,7}$'
ON CONFLICT (car_id, slug) DO NOTHING;

COMMENT ON COLUMN public.new_cars.versions IS 'DEPRECATED: replaced by the new_car_versions table';

-- Example spec sheets for the example cars.
WITH data(car_slug, name, places, portes, energie, moteur, cylindree, cylindres, puissance, puissance_fiscale, couple,
          boite, rapports, transmission, acceleration, vitesse_max, conso_urbaine, conso_extra_urbaine, conso_mixte, co2,
          longueur, largeur, hauteur, empattement, coffre, reservoir, poids) AS (
  VALUES
  ('kia-picanto','1.0 L Style','5','5','Essence','1.0 L MPI','998','3','67','4','96','Manuelle','5','Traction','14,6','161','5,6','4,0','4,6','105','3595','1595','1485','2400','255','35','935'),
  ('kia-picanto','1.2 L GT Line BVA','5','5','Essence','1.2 L MPI','1197','4','84','5','122','Automatique','4','Traction','13,7','172','6,9','4,6','5,4','124','3595','1595','1485','2400','255','35','980'),
  ('hyundai-i20','1.2 L Smart','5','5','Essence','1.2 L MPI','1197','4','84','5','118','Manuelle','5','Traction','13,1','173','6,6','4,4','5,2','119','4040','1775','1450','2580','352','40','1045'),
  ('hyundai-i20','1.4 L High Grade BVA','5','5','Essence','1.4 L MPI','1368','4','100','6','134','Automatique','6','Traction','12,2','180','7,9','4,9','6,0','138','4040','1775','1450','2580','352','40','1100'),
  ('renault-clio','1.0 TCe Evolution','5','5','Essence','1.0 TCe','999','3','90','5','160','Manuelle','6','Traction','12,2','180','6,3','4,3','5,0','115','4050','1798','1440','2583','391','42','1100'),
  ('renault-clio','1.0 TCe Techno BVA','5','5','Essence','1.0 TCe','999','3','90','5','142','Automatique','Variation continue','Traction','12,4','175','6,5','4,5','5,3','120','4050','1798','1440','2583','391','42','1140'),
  ('citroen-c3','1.2 PureTech Feel','5','5','Essence','1.2 PureTech','1199','3','83','5','118','Manuelle','5','Traction','13,3','169','5,9','4,1','4,8','109','3996','1749','1474','2540','300','45','980'),
  ('citroen-c3','1.2 PureTech Shine EAT6','5','5','Essence','1.2 PureTech','1199','3','110','6','205','Automatique','6','Traction','10,9','188','6,3','4,3','5,0','115','3996','1749','1474','2540','300','45','1090'),
  ('peugeot-208','1.2 PureTech Active','5','5','Essence','1.2 PureTech','1199','3','100','6','205','Manuelle','6','Traction','9,9','188','5,5','3,9','4,5','103','4055','1745','1430','2540','311','44','1090'),
  ('peugeot-208','1.2 PureTech Allure EAT8','5','5','Essence','1.2 PureTech','1199','3','100','6','205','Automatique','8','Traction','10,8','188','5,9','4,1','4,8','109','4055','1745','1430','2540','311','44','1165'),
  ('volkswagen-golf','1.4 TSI Life DSG','5','5','Essence','1.4 TSI','1395','4','150','8','250','Automatique','7','Traction','8,5','224','7,0','4,7','5,6','128','4284','1789','1456','2636','380','50','1340'),
  ('volkswagen-golf','1.4 TSI R-Line DSG','5','5','Essence','1.4 TSI','1395','4','150','8','250','Automatique','7','Traction','8,5','224','7,1','4,8','5,7','130','4284','1789','1456','2636','380','50','1365'),
  ('toyota-hilux','2.4 D-4D Simple cabine 4x2','2','2','Diesel','2.4 D-4D','2393','4','150','10','400','Manuelle','6','Propulsion','12,8','170','8,6','6,4','7,2','189','5330','1800','1795','3085',NULL,'80','1890'),
  ('toyota-hilux','2.4 D-4D Double cabine 4x4','5','4','Diesel','2.4 D-4D','2393','4','150','10','400','Manuelle','6','4x4','13,2','170','9,0','6,8','7,6','199','5325','1855','1815','3085',NULL,'80','2095'),
  ('mercedes-benz-classe-c','C 200 Avantgarde','5','4','Essence','1.5 Turbo hybride léger','1496','4','204','11','300','Automatique','9','Propulsion','7,3','246','8,4','5,2','6,4','146','4751','1820','1438','2865','455','66','1650'),
  ('mercedes-benz-classe-c','C 200 AMG Line','5','4','Essence','1.5 Turbo hybride léger','1496','4','204','11','300','Automatique','9','Propulsion','7,3','246','8,5','5,3','6,5','148','4751','1820','1438','2865','455','66','1665')
)
UPDATE public.new_car_versions v
SET specs = jsonb_strip_nulls(jsonb_build_object(
      'places', d.places, 'portes', d.portes, 'garantie', '3 ans ou 100 000 km',
      'energie', d.energie, 'moteur', d.moteur, 'cylindree', d.cylindree, 'cylindres', d.cylindres,
      'puissance', d.puissance, 'puissance_fiscale', d.puissance_fiscale, 'couple', d.couple,
      'boite', d.boite, 'rapports', d.rapports, 'transmission', d.transmission,
      'acceleration', d.acceleration, 'vitesse_max', d.vitesse_max
    ) || jsonb_build_object(
      'conso_urbaine', d.conso_urbaine, 'conso_extra_urbaine', d.conso_extra_urbaine,
      'conso_mixte', d.conso_mixte, 'co2', d.co2,
      'longueur', d.longueur, 'largeur', d.largeur, 'hauteur', d.hauteur, 'empattement', d.empattement,
      'coffre', d.coffre, 'reservoir', d.reservoir, 'poids', d.poids
    )),
    equipment = CASE
      WHEN v.price > c.price_from OR c.price_from >= 100000 THEN jsonb_build_object(
        'securite', jsonb_build_array('ABS avec répartiteur de freinage', 'Airbags frontaux, latéraux et rideaux', 'Contrôle de stabilité (ESP)', 'Fixations Isofix', 'Aide au démarrage en côte', 'Freinage automatique d''urgence', 'Surveillance de la pression des pneus'),
        'confort', jsonb_build_array('Climatisation automatique', 'Vitres électriques avant et arrière', 'Volant réglable en hauteur et en profondeur', 'Démarrage sans clé', 'Régulateur et limiteur de vitesse'),
        'exterieur', jsonb_build_array('Jantes en alliage', 'Projecteurs à LED', 'Rétroviseurs électriques rabattables', 'Antibrouillards'),
        'multimedia', jsonb_build_array('Écran tactile', 'Bluetooth et prises USB', 'Apple CarPlay et Android Auto', 'Caméra de recul', 'Radar de stationnement arrière'))
      ELSE jsonb_build_object(
        'securite', jsonb_build_array('ABS avec répartiteur de freinage', 'Airbags frontaux', 'Contrôle de stabilité (ESP)', 'Fixations Isofix', 'Aide au démarrage en côte'),
        'confort', jsonb_build_array('Climatisation manuelle', 'Vitres électriques avant', 'Volant réglable en hauteur', 'Fermeture centralisée à distance'),
        'exterieur', jsonb_build_array('Jantes en acier', 'Feux de jour à LED', 'Rétroviseurs électriques'),
        'multimedia', jsonb_build_array('Écran tactile', 'Bluetooth et prise USB', 'Commandes au volant'))
    END
FROM data d, public.new_cars c
WHERE c.id = v.car_id AND c.slug = d.car_slug AND v.name = d.name;