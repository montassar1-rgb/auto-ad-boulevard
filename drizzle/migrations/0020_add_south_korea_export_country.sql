ALTER TABLE public.profiles DROP CONSTRAINT profiles_export_country;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_export_country CHECK (
 (account_type <> 'export' OR country IS NOT NULL)
 AND (country IS NULL OR country IN ('Allemagne','Autriche','Belgique','Bulgarie','Croatie','Danemark','Espagne','Finlande','France','Grèce','Hongrie','Irlande','Italie','Luxembourg','Norvège','Pays-Bas','Pologne','Portugal','République tchèque','Roumanie','Royaume-Uni','Slovaquie','Slovénie','Suède','Suisse','Chine','Corée du Sud','Arabie saoudite','Bahreïn','Émirats arabes unis','Koweït','Oman','Qatar'))
);