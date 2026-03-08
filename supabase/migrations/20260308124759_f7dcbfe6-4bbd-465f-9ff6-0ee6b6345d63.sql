
-- Foods table (administrable food database)
CREATE TABLE public.foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'outros',
  calories_per_100g numeric NOT NULL DEFAULT 0,
  protein_per_100g numeric NOT NULL DEFAULT 0,
  carbs_per_100g numeric NOT NULL DEFAULT 0,
  fat_per_100g numeric NOT NULL DEFAULT 0,
  fiber_per_100g numeric NOT NULL DEFAULT 0,
  base_portion_g numeric NOT NULL DEFAULT 100,
  processing_level text NOT NULL DEFAULT 'natural',
  glycemic_impact text NOT NULL DEFAULT 'low',
  tags text[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.foods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage foods" ON public.foods FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated read foods" ON public.foods FOR SELECT TO authenticated USING (true);

-- Announcements table
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  announcement_type text NOT NULL DEFAULT 'general',
  active boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage announcements" ON public.announcements FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Users read active announcements" ON public.announcements FOR SELECT TO authenticated USING (active = true);

-- Admin logs table
CREATE TABLE public.admin_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage logs" ON public.admin_logs FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Add moderation columns to community_posts
ALTER TABLE public.community_posts ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'published';
ALTER TABLE public.community_posts ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false;
ALTER TABLE public.community_posts ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false;
ALTER TABLE public.community_posts ADD COLUMN IF NOT EXISTS report_count integer NOT NULL DEFAULT 0;

-- Add category and premium flag to recipes
ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'geral';
ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS is_premium boolean NOT NULL DEFAULT false;
ALTER TABLE public.recipes ADD COLUMN IF NOT EXISTS goal text NOT NULL DEFAULT 'geral';

-- Add plan_type to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_type text NOT NULL DEFAULT 'free';
