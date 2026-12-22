ALTER TABLE public.charging_stations
  ADD COLUMN delegation text NOT NULL DEFAULT '';

UPDATE public.charging_stations
SET delegation = CASE id
  WHEN '5d835707-0448-4acd-9fd3-249152ae188a'::uuid THEN 'Ariana Ville'
  WHEN '5d1d508d-5643-43be-8da8-ceb025611c49'::uuid THEN 'Ariana Ville'
  WHEN '6577119c-51ab-48a7-ba20-bd447ca581f5'::uuid THEN 'El Jem'
  WHEN 'ba7a4cb6-ceed-4af9-a7cf-d1ffa6c14078'::uuid THEN 'Tabarka'
  WHEN 'c66c8b8a-eed8-4adb-8df2-948fdb1f3ef2'::uuid THEN 'Gabès'
  WHEN '6a6d9b6b-a59e-45d3-a195-cf93aa70e497'::uuid THEN 'Monastir'
  WHEN 'bea10e68-0208-4e03-8100-c336e73e5da1'::uuid THEN 'Ben Arous'
  WHEN 'dee4d26d-7aee-407f-9dfe-0e5b6a6b3e6b'::uuid THEN 'El Mourouj'
  WHEN '7d6775d5-b5e2-4e17-83dc-a6cfc48aae7a'::uuid THEN 'Korba'
  WHEN 'dbb2af6d-d537-4243-acad-136f53ff611c'::uuid THEN 'Hammamet'
  WHEN '213665bb-c2e4-4b38-8632-c855c64dfdd4'::uuid THEN 'Grombalia'
  WHEN '6f431910-8eb3-4221-9351-1e1cd994e1da'::uuid THEN 'Grombalia'
  WHEN 'a114bce2-9e33-4665-9e00-3662e869dc0d'::uuid THEN 'Sfax Ville'
  WHEN '48124390-4243-43ed-a07e-c79495f4da57'::uuid THEN 'Sfax Ville'
  WHEN 'd5cb0bd0-5b76-4807-91f5-abd5b05be745'::uuid THEN 'Sfax Ville'
  WHEN 'be0014e6-1f89-4d06-9be6-5c9dffe515ec'::uuid THEN 'Agareb'
  WHEN '1e49aaa1-d03c-4e97-81ab-79929efe30e3'::uuid THEN 'Akouda'
  WHEN '9541de27-44b6-45b8-b759-26602572827c'::uuid THEN 'Sousse'
  WHEN 'fdfad93b-74ed-4043-81e2-cd94fa59fe73'::uuid THEN 'Sidi Khelifa'
  WHEN '080286bf-4c2b-4c44-adcd-f7e8f7aa7900'::uuid THEN 'Sousse'
  WHEN '530ec813-a54b-4419-a8ca-5272a6dc17af'::uuid THEN 'La Goulette'
  WHEN 'aa3e2585-764d-42d7-b940-74a39769a368'::uuid THEN 'La Marsa'
  WHEN 'f53ce588-2176-4baf-b32e-f9f3ae86947f'::uuid THEN 'Le Lac'
  WHEN '374248a0-e1fe-47c6-b723-83c5c6eba6ef'::uuid THEN 'L’Aouina'
  WHEN '10a61800-29ba-4ad2-ae33-47f329b1079e'::uuid THEN 'Charguia'
  WHEN 'e4aad7bc-2edf-48c4-9d31-9bfa9ed94b28'::uuid THEN 'Charguia'
  WHEN '9657afd1-b7a0-4543-b8d2-ad93ebd06a6a'::uuid THEN 'La Marsa'
  WHEN '314f8c16-604d-4f7f-9f83-ac2f61ad6538'::uuid THEN 'La Marsa'
  ELSE delegation
END;

ALTER TABLE public.charging_stations
  ADD CONSTRAINT charging_stations_delegation_required CHECK (btrim(delegation) <> '') NOT VALID,
  ADD CONSTRAINT charging_stations_delegation_length CHECK (char_length(delegation) <= 100) NOT VALID;

ALTER TABLE public.charging_stations
  VALIDATE CONSTRAINT charging_stations_delegation_required,
  VALIDATE CONSTRAINT charging_stations_delegation_length;

CREATE INDEX charging_stations_region_delegation_idx
  ON public.charging_stations (region, delegation);