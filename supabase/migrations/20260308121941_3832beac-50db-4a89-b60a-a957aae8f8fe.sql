
-- Recipes table
CREATE TABLE public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NULL DEFAULT '',
  image_url text NULL,
  video_url text NULL,
  servings integer NOT NULL DEFAULT 1,
  prep_time_minutes integer NOT NULL DEFAULT 0,
  calories_per_serving integer NULL DEFAULT 0,
  protein_per_serving numeric NULL DEFAULT 0,
  carbs_per_serving numeric NULL DEFAULT 0,
  fat_per_serving numeric NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read published recipes" ON public.recipes
  FOR SELECT TO authenticated
  USING (published = true);

CREATE POLICY "Admins manage recipes" ON public.recipes
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Recipe ingredients
CREATE TABLE public.recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  name text NOT NULL,
  quantity numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'g',
  position integer NOT NULL DEFAULT 0
);

ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read ingredients of published recipes" ON public.recipe_ingredients
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.recipes WHERE id = recipe_id AND published = true));

CREATE POLICY "Admins manage ingredients" ON public.recipe_ingredients
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Recipe steps
CREATE TABLE public.recipe_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  step_number integer NOT NULL DEFAULT 1,
  instruction text NOT NULL
);

ALTER TABLE public.recipe_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read steps of published recipes" ON public.recipe_steps
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.recipes WHERE id = recipe_id AND published = true));

CREATE POLICY "Admins manage steps" ON public.recipe_steps
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Storage bucket for recipe images
INSERT INTO storage.buckets (id, name, public) VALUES ('recipe-images', 'recipe-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Admins upload recipe images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'recipe-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete recipe images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'recipe-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public view recipe images" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'recipe-images');
