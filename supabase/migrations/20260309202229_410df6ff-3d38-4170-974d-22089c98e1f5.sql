
-- Food requests table for user food suggestions with AI analysis
CREATE TABLE public.food_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  food_name text NOT NULL,
  preparation text DEFAULT '',
  ai_calories_per_100g numeric DEFAULT 0,
  ai_protein_per_100g numeric DEFAULT 0,
  ai_carbs_per_100g numeric DEFAULT 0,
  ai_fat_per_100g numeric DEFAULT 0,
  ai_fiber_per_100g numeric DEFAULT 0,
  ai_category text DEFAULT 'outros',
  ai_processing_level text DEFAULT 'natural',
  ai_glycemic_impact text DEFAULT 'low',
  status text NOT NULL DEFAULT 'pending',
  admin_notes text DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  reviewed_at timestamp with time zone
);

ALTER TABLE public.food_requests ENABLE ROW LEVEL SECURITY;

-- Users can insert their own requests
CREATE POLICY "Users insert own food requests" ON public.food_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can read their own requests
CREATE POLICY "Users read own food requests" ON public.food_requests
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Admins manage all food requests
CREATE POLICY "Admins manage food requests" ON public.food_requests
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Add can_add_foods flag to profiles for auto-approve users
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS can_add_foods boolean NOT NULL DEFAULT false;
