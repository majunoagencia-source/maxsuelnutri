
-- Workout sessions table
CREATE TABLE public.workout_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  workout_date date NOT NULL DEFAULT CURRENT_DATE,
  workout_type text NOT NULL DEFAULT 'walk',
  status text NOT NULL DEFAULT 'active',
  started_at timestamp with time zone NOT NULL DEFAULT now(),
  ended_at timestamp with time zone,
  total_duration_seconds integer NOT NULL DEFAULT 0,
  total_calories integer NOT NULL DEFAULT 0,
  notes text DEFAULT '',
  photo_url text,
  community_post_id uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Workout blocks table (intensity segments within a session)
CREATE TABLE public.workout_blocks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  block_order integer NOT NULL DEFAULT 0,
  activity_type text NOT NULL DEFAULT 'walk',
  intensity text NOT NULL DEFAULT 'moderate',
  duration_seconds integer NOT NULL DEFAULT 0,
  calories_burned integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_blocks ENABLE ROW LEVEL SECURITY;

-- RLS for workout_sessions
CREATE POLICY "Users manage own workout sessions" ON public.workout_sessions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins read all workout sessions" ON public.workout_sessions
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS for workout_blocks
CREATE POLICY "Users manage own workout blocks" ON public.workout_blocks
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.workout_sessions ws
    WHERE ws.id = workout_blocks.session_id AND ws.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.workout_sessions ws
    WHERE ws.id = workout_blocks.session_id AND ws.user_id = auth.uid()
  ));

CREATE POLICY "Admins read all workout blocks" ON public.workout_blocks
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Create storage bucket for workout photos
INSERT INTO storage.buckets (id, name, public) VALUES ('workout-photos', 'workout-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS for workout-photos
CREATE POLICY "Users upload own workout photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'workout-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Anyone can view workout photos" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'workout-photos');

CREATE POLICY "Users delete own workout photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'workout-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
