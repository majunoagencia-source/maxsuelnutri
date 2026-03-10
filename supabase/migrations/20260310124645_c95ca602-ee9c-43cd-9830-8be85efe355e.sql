ALTER TABLE public.profiles ALTER COLUMN active SET DEFAULT false;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, active)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', 'Visitante'), false);
  RETURN NEW;
END;
$$;