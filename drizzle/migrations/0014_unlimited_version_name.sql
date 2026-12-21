ALTER TABLE public.new_car_versions DROP CONSTRAINT new_car_versions_name_check;
ALTER TABLE public.new_car_versions ADD CONSTRAINT new_car_versions_name_check CHECK (char_length(btrim(name)) >= 1);