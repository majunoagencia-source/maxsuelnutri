INSERT INTO public.profiles (id, name, active)
VALUES ('9d6b2538-aec3-490d-a47c-667240f0373e', 'Kassiws Klay', false)
ON CONFLICT (id) DO NOTHING;