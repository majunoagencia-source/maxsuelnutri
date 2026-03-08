
-- Create saved_posts table for bookmarking
CREATE TABLE public.saved_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, post_id)
);

ALTER TABLE public.saved_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own saved posts"
  ON public.saved_posts FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users read own saved posts"
  ON public.saved_posts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Add image_url to community_posts for image posts
ALTER TABLE public.community_posts ADD COLUMN IF NOT EXISTS image_url text;
