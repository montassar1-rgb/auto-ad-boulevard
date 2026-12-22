CREATE TABLE public.charging_stations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 200),
 region text NOT NULL CHECK (length(trim(region)) BETWEEN 1 AND 100),
 address text NOT NULL DEFAULT '' CHECK (length(address)<=1000),
 maps_url text NOT NULL CHECK (maps_url ~ '^https://[^[:space:]]+$'),
 note text NOT NULL DEFAULT '' CHECK (length(note)<=2000),
 source_url text NOT NULL DEFAULT '' CHECK (source_url='' OR source_url ~ '^https://[^[:space:]]+$'),
 search_text text GENERATED ALWAYS AS (lower(translate(name || ' ' || region || ' ' || address, 'ÀÂÄÉÈÊËÎÏÔÖÙÛÜÇàâäéèêëîïôöùûüç', 'AAAEEEEIIOOUUUCaaaeeeeiioouuuc'))) STORED,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.charging_stations TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.charging_stations TO authenticated;
GRANT ALL ON public.charging_stations TO service_role;
ALTER TABLE public.charging_stations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public charging station list" ON public.charging_stations FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY "Admins manage charging stations" ON public.charging_stations FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE INDEX charging_stations_name_id_idx ON public.charging_stations(name,id);
CREATE INDEX charging_stations_region_name_id_idx ON public.charging_stations(region,name,id);
INSERT INTO public.charging_stations(name,region,maps_url,note,source_url) SELECT name,region,maps_url,note,'https://bornederecharge.tn/carte-des-bornes-de-recharge-tunisie/' FROM (VALUES
('MG MAXI (Marsa)','Tunis','https://maps.app.goo.gl/smUQQspX3zJxvZ1CA',''),
('Showroom MG (Charguia 1)','Tunis','https://maps.app.goo.gl/TkrurKZWWB2BAdag9',''),
('Station Agil (Route La Marsa)','Tunis','https://maps.app.goo.gl/rF7HPDNdG3qHzFhHA',''),
('Station Total (Route La Marsa)','Tunis','https://maps.app.goo.gl/XqhaXxbLkmHhbbR19',''),
('Mövenpick Hotel (Lac)','Tunis','https://maps.app.goo.gl/7tmNveg8sUJtvVGS6',''),
('Audi Ennakl (La Goulette)','Tunis','https://maps.app.goo.gl/uoRU3ySAVMmMdSSt9',''),
('Résidence Nawar (l''Aouina)','Tunis','https://maps.app.goo.gl/BZDPCSH1ZAcvKdxXA',''),
('Showroom Jaecoo (Charguia 1)','Tunis','https://maps.app.goo.gl/Xe3XE81QTLQ3V2tr7',''),
('Station Shell A1 (El Mourouj)','Ben Arous','https://maps.app.goo.gl/jFVRyXp4Hvid8afb7',''),
('Showroom BYD (Bir El Kassaa)','Ben Arous','https://maps.app.goo.gl/r5JsuDwQhAiZ157C6',''),
('Station Agil (Route Bizerte)','Ariana','https://maps.app.goo.gl/S6b8r8dTorzmKvUB9',''),
('Tunis City (Ariana)','Ariana','https://maps.app.goo.gl/c6114XybvxKXckpS6',''),
('HôtelAfrica Jade (Korba)','Nabeul','https://maps.app.goo.gl/cWiU197wueBLmVQR6',''),
('Magic Life Manar (Mrezga)','Nabeul','https://maps.app.goo.gl/PZdotbLTJs84gHv6A','Emplacement à confirmer : la source utilise le même lien pour deux lieux à Grombalia.'),
('Station Shell (Grombalia)','Nabeul','https://maps.app.goo.gl/PZdotbLTJs84gHv6A','Emplacement à confirmer : la source utilise le même lien pour deux lieux à Grombalia.'),
('Station Total (Grombalia)','Nabeul','https://maps.app.goo.gl/vgTkr4EGgK2cKChs9',''),
('Station Shell (Sidi Khelifa)','Sousse','https://maps.app.goo.gl/n1BAnauNUihKRfeJ8',''),
('Mall of Sousse (Akouda)','Sousse','https://maps.app.goo.gl/QtuRDnvRKdfJjKDA8',''),
('Station Total (Sousse)','Sousse','https://maps.app.goo.gl/XLxiNpAabBiNCjzeA',''),
('Mövenpick Hotel (Sousse)','Sousse','https://maps.app.goo.gl/Anz6qpGL5Nh7xJyA6',''),
('Station Repos (Agareb)','Sfax','https://maps.app.goo.gl/W1qCtZyHP7183WwL9',''),
('La Municipalité (Sfax)','Sfax','https://maps.app.goo.gl/2WZF2dKDS7tXHHF68',''),
('Mövenpick Hotel (Sfax)','Sfax','https://maps.app.goo.gl/LTzJYS1UpybPfj6T8',''),
('Route Nationale 1 (Sfax)','Sfax','https://maps.app.goo.gl/zscYeEANqXwMDo23A',''),
('Showroom KIA (Monastir)','Autres','https://maps.app.goo.gl/kJnbdWQHNgtyjCDn8',''),
('Hôtel La Cigale (Tabarka)','Autres','https://maps.app.goo.gl/ZeboVyDc1Z8Vp7zd7',''),
('Aire de Service ElJem (Mahdia)','Autres','https://maps.app.goo.gl/qD9gNo2WZczbkQu68',''),
('Route Nationale 1 (Gabés)','Autres','https://maps.app.goo.gl/EfKwaGYNEqpgfAER6','')
) AS initial(name,region,maps_url,note);