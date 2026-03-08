
-- Add privacy setting to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS community_visibility text NOT NULL DEFAULT 'community';

-- Community posts (auto-generated activity feed)
CREATE TABLE public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  post_type text NOT NULL DEFAULT 'activity',
  activity_type text NOT NULL,
  content text NOT NULL,
  metadata jsonb NULL DEFAULT '{}',
  visibility text NOT NULL DEFAULT 'community',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read community posts" ON public.community_posts
  FOR SELECT TO authenticated
  USING (visibility = 'community' OR user_id = auth.uid());

CREATE POLICY "Users manage own posts" ON public.community_posts
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins manage all posts" ON public.community_posts
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Post likes
CREATE TABLE public.post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(post_id, user_id)
);
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own likes" ON public.post_likes
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users read all likes" ON public.post_likes
  FOR SELECT TO authenticated
  USING (true);

-- Post comments
CREATE TABLE public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read all comments" ON public.post_comments
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users manage own comments" ON public.post_comments
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Follows
CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL,
  following_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(follower_id, following_id)
);
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own follows" ON public.follows
  FOR ALL TO authenticated
  USING (follower_id = auth.uid())
  WITH CHECK (follower_id = auth.uid());

CREATE POLICY "Users read all follows" ON public.follows
  FOR SELECT TO authenticated
  USING (true);

-- Challenges
CREATE TABLE public.challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NULL,
  challenge_type text NOT NULL,
  duration_days integer NOT NULL DEFAULT 7,
  goal_value numeric NOT NULL DEFAULT 1,
  icon text NULL DEFAULT '🏆',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active challenges" ON public.challenges
  FOR SELECT TO authenticated
  USING (active = true);

CREATE POLICY "Admins manage challenges" ON public.challenges
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Challenge participants
CREATE TABLE public.challenge_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  progress numeric NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(challenge_id, user_id)
);
ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own participation" ON public.challenge_participants
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users read all participations" ON public.challenge_participants
  FOR SELECT TO authenticated
  USING (true);

-- User badges
CREATE TABLE public.user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  badge_name text NOT NULL,
  badge_icon text NOT NULL DEFAULT '🏅',
  badge_description text NULL,
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_name)
);
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read all badges" ON public.user_badges
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "System inserts badges" ON public.user_badges
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Seed some default challenges
INSERT INTO public.challenges (title, description, challenge_type, duration_days, goal_value, icon) VALUES
  ('7 dias bebendo água', 'Atinja sua meta de água por 7 dias seguidos', 'water_streak', 7, 7, '💧'),
  ('7 dias registrando refeições', 'Registre todas as refeições por 7 dias', 'meal_streak', 7, 7, '🍎'),
  ('5 dias de jejum 16h', 'Complete 5 jejuns de 16 horas', 'fasting_streak', 7, 5, '⏱️'),
  ('Primeira semana ativa', 'Registre atividades físicas por 7 dias', 'activity_streak', 7, 7, '🏃');
