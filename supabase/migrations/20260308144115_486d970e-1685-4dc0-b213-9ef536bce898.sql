
-- Recipe likes
CREATE TABLE public.recipe_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(recipe_id, user_id)
);
ALTER TABLE public.recipe_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own recipe likes" ON public.recipe_likes FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users read all recipe likes" ON public.recipe_likes FOR SELECT USING (true);

-- Recipe saves/favorites
CREATE TABLE public.recipe_saves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(recipe_id, user_id)
);
ALTER TABLE public.recipe_saves ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own recipe saves" ON public.recipe_saves FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users read own recipe saves" ON public.recipe_saves FOR SELECT USING (user_id = auth.uid());

-- Recipe comments
CREATE TABLE public.recipe_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.recipe_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read all recipe comments" ON public.recipe_comments FOR SELECT USING (true);
CREATE POLICY "Users insert own recipe comments" ON public.recipe_comments FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users delete own recipe comments" ON public.recipe_comments FOR DELETE USING (user_id = auth.uid());
CREATE POLICY "Admins manage recipe comments" ON public.recipe_comments FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
