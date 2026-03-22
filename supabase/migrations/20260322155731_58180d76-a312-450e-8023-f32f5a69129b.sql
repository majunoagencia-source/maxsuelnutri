
-- Add food_type, confidence_score, source to foods table
ALTER TABLE public.foods ADD COLUMN IF NOT EXISTS food_type text NOT NULL DEFAULT 'ingredient';
ALTER TABLE public.foods ADD COLUMN IF NOT EXISTS confidence_score integer NOT NULL DEFAULT 5;
ALTER TABLE public.foods ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'admin';

-- User-created foods
CREATE TABLE public.user_foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'outros',
  food_type text NOT NULL DEFAULT 'ingredient',
  calories_per_100g numeric NOT NULL DEFAULT 0,
  protein_per_100g numeric NOT NULL DEFAULT 0,
  carbs_per_100g numeric NOT NULL DEFAULT 0,
  fat_per_100g numeric NOT NULL DEFAULT 0,
  fiber_per_100g numeric NOT NULL DEFAULT 0,
  base_portion_g numeric NOT NULL DEFAULT 100,
  label_photo_url text,
  portion_description text,
  status text NOT NULL DEFAULT 'private',
  confidence_score integer NOT NULL DEFAULT 2,
  admin_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  source text NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_foods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own user_foods" ON public.user_foods FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users read approved user_foods" ON public.user_foods FOR SELECT TO authenticated
  USING (status IN ('approved', 'published'));
CREATE POLICY "Admins manage all user_foods" ON public.user_foods FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- User recipes
CREATE TABLE public.user_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  total_weight_g numeric NOT NULL DEFAULT 0,
  servings integer NOT NULL DEFAULT 1,
  calories_per_serving numeric NOT NULL DEFAULT 0,
  protein_per_serving numeric NOT NULL DEFAULT 0,
  carbs_per_serving numeric NOT NULL DEFAULT 0,
  fat_per_serving numeric NOT NULL DEFAULT 0,
  fiber_per_serving numeric NOT NULL DEFAULT 0,
  photo_url text,
  notes text,
  status text NOT NULL DEFAULT 'private',
  confidence_score integer NOT NULL DEFAULT 3,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_recipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own recipes" ON public.user_recipes FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users read approved recipes" ON public.user_recipes FOR SELECT TO authenticated
  USING (status IN ('approved', 'published'));
CREATE POLICY "Admins manage all user_recipes" ON public.user_recipes FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Recipe ingredients
CREATE TABLE public.user_recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.user_recipes(id) ON DELETE CASCADE,
  food_id uuid REFERENCES public.foods(id),
  user_food_id uuid REFERENCES public.user_foods(id),
  food_name text NOT NULL DEFAULT '',
  quantity_g numeric NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_recipe_ingredients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own recipe ingredients" ON public.user_recipe_ingredients FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_recipes r WHERE r.id = recipe_id AND r.user_id = auth.uid()));
CREATE POLICY "Admins manage all recipe ingredients" ON public.user_recipe_ingredients FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Search misses tracking
CREATE TABLE public.search_misses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  search_term text NOT NULL,
  searched_at timestamptz NOT NULL DEFAULT now(),
  resolved boolean NOT NULL DEFAULT false
);

ALTER TABLE public.search_misses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert search misses" ON public.search_misses FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY "Admins manage search misses" ON public.search_misses FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
