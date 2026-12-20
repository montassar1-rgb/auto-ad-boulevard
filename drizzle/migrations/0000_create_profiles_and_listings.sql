CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  account_type text NOT NULL CHECK (account_type IN ('particulier','garage')),
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 80),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 6 AND 20),
  city text NOT NULL CHECK (char_length(city) BETWEEN 2 AND 60),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Users create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  seller_type text NOT NULL CHECK (seller_type IN ('particulier','garage')),
  seller_name text NOT NULL,
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 6 AND 20),
  city text NOT NULL CHECK (char_length(city) BETWEEN 2 AND 60),
  title text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 100),
  brand text NOT NULL CHECK (char_length(brand) BETWEEN 2 AND 40),
  model text NOT NULL CHECK (char_length(model) BETWEEN 1 AND 60),
  year integer NOT NULL CHECK (year BETWEEN 1950 AND 2100),
  mileage integer NOT NULL CHECK (mileage BETWEEN 0 AND 2000000),
  fuel text NOT NULL CHECK (fuel IN ('essence','diesel','hybride','electrique','gpl')),
  gearbox text NOT NULL CHECK (gearbox IN ('manuelle','automatique')),
  price integer NOT NULL CHECK (price > 0 AND price < 100000000),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 3000),
  images text[] NOT NULL DEFAULT '{}' CHECK (cardinality(images) <= 8),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','sold')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX listings_status_created_idx ON public.listings (status, created_at DESC, id);
CREATE INDEX listings_user_created_idx ON public.listings (user_id, created_at DESC);
CREATE INDEX listings_brand_idx ON public.listings (brand);

GRANT SELECT ON public.listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listings TO authenticated;
GRANT ALL ON public.listings TO service_role;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads active listings" ON public.listings FOR SELECT TO anon USING (status = 'active');
CREATE POLICY "Signed-in reads active or own listings" ON public.listings FOR SELECT TO authenticated USING (status = 'active' OR user_id = (select auth.uid()));
CREATE POLICY "Sellers create own listings" ON public.listings FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Sellers update own listings" ON public.listings FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Sellers delete own listings" ON public.listings FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.set_listing_seller()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  p public.profiles%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT * INTO p FROM public.profiles WHERE id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profil vendeur requis pour publier une annonce';
  END IF;
  NEW.user_id := auth.uid();
  NEW.seller_type := p.account_type;
  NEW.seller_name := p.display_name;
  IF TG_OP = 'UPDATE' THEN
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER listings_set_seller BEFORE INSERT OR UPDATE ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.set_listing_seller();

CREATE POLICY "Sellers upload own listing photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'listing-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Sellers read own listing photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'listing-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Sellers delete own listing photos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'listing-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);

INSERT INTO public.listings (user_id, seller_type, seller_name, phone, city, title, brand, model, year, mileage, fuel, gearbox, price, description, images, created_at) VALUES
('00000000-0000-0000-0000-0000000000a1','particulier','Sami B.','+216 20 000 001','Tunis','Peugeot 208 Active, première main','Peugeot','208',2019,68000,'essence','manuelle',42500,'Voiture en très bon état, première main, entretien à jour chez le concessionnaire. Climatisation, écran tactile, radar de recul. Visible sur rendez-vous.',ARRAY['/__l5e/assets-v1/93f1e597-b47c-4b0b-a940-0e8cd1ef67db/p208.jpg'], now() - interval '2 hours'),
('00000000-0000-0000-0000-0000000000b1','garage','Garage El Menzah Auto','+216 71 000 002','Ariana','Volkswagen Golf 7 TDI, garantie 6 mois','Volkswagen','Golf 7',2018,112000,'diesel','automatique',68000,'Golf 7 révisée dans notre atelier, garantie 6 mois moteur et boîte. Jantes alliage, régulateur de vitesse, caméra de recul. Facilités de paiement possibles.',ARRAY['/__l5e/assets-v1/112b36f9-1c46-40af-ae6a-80edcc0f2417/golf.jpg'], now() - interval '5 hours'),
('00000000-0000-0000-0000-0000000000a2','particulier','Ines T.','+216 22 000 003','Sousse','Kia Picanto, idéale en ville','Kia','Picanto',2017,84000,'essence','manuelle',27900,'Petite citadine économique, très peu gourmande. Pneus neufs, visite technique valide. Jamais accidentée.',ARRAY['/__l5e/assets-v1/f6ffb968-7801-4f02-b4c6-b78ef373e602/picanto.jpg'], now() - interval '1 day'),
('00000000-0000-0000-0000-0000000000b2','garage','Sfax Motors','+216 74 000 004','Sfax','Renault Clio 4 Limited, comme neuve','Renault','Clio 4',2020,45000,'essence','manuelle',47500,'Clio 4 finition Limited, faible kilométrage, carnet d''entretien complet. Véhicule contrôlé sur 80 points par nos mécaniciens.',ARRAY['/__l5e/assets-v1/f2e68b9c-f745-4036-9de1-bb62008b2a65/clio.jpg'], now() - interval '1 day 6 hours'),
('00000000-0000-0000-0000-0000000000a3','particulier','Mehdi K.','+216 55 000 005','Nabeul','Hyundai i20, très bon état','Hyundai','i20',2016,131000,'essence','manuelle',31000,'Hyundai i20 bien entretenue, climatisation, vitres électriques, bluetooth. Vente pour cause d''achat d''un véhicule plus grand.',ARRAY['/__l5e/assets-v1/421ff2ac-8206-45cd-8f0b-4eaddaa9cf60/i20.jpg'], now() - interval '2 days'),
('00000000-0000-0000-0000-0000000000b3','garage','Auto Sahel Occasions','+216 73 000 006','Monastir','Toyota Hilux double cabine 4x4','Toyota','Hilux',2019,98000,'diesel','manuelle',115000,'Pick-up robuste, 4x4, double cabine. Idéal pour usage professionnel. Révision complète effectuée, garantie 3 mois.',ARRAY['/__l5e/assets-v1/2ea8f421-6d8b-4131-b950-592d7c7f0407/hilux.jpg'], now() - interval '3 days'),
('00000000-0000-0000-0000-0000000000b1','garage','Garage El Menzah Auto','+216 71 000 002','Ariana','Mercedes Classe C 180 Avantgarde','Mercedes-Benz','Classe C',2017,89000,'essence','automatique',125000,'Classe C 180 Avantgarde, cuir, GPS, toit ouvrant, feux LED. Historique d''entretien disponible. Reprise de votre ancien véhicule possible.',ARRAY['/__l5e/assets-v1/56684d5d-7e2f-46aa-bcb1-0291216b61e8/classec.jpg'], now() - interval '4 days'),
('00000000-0000-0000-0000-0000000000a4','particulier','Amira S.','+216 98 000 007','Bizerte','Citroën C3 Shine, faible kilométrage','Citroën','C3',2020,39000,'essence','automatique',52000,'C3 Shine boîte automatique, première main, toujours garée au garage. Écran tactile, aide au stationnement, Apple CarPlay.',ARRAY['/__l5e/assets-v1/344cc8a9-da21-4cbb-9b82-141944484bb9/c3.jpg'], now() - interval '5 days');