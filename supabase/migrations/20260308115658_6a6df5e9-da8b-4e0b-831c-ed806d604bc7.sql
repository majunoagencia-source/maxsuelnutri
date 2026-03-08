
-- Fasting sessions table
CREATE TABLE public.fasting_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_hours integer NOT NULL DEFAULT 16,
  started_at timestamptz NOT NULL DEFAULT now(),
  paused_at timestamptz,
  ended_at timestamptz,
  total_paused_seconds integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fasting_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own fasting sessions" ON public.fasting_sessions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins read all fasting sessions" ON public.fasting_sessions
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Sleep logs table
CREATE TABLE public.sleep_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sleep_date date NOT NULL DEFAULT CURRENT_DATE,
  slept_at timestamptz NOT NULL,
  woke_at timestamptz NOT NULL,
  duration_hours numeric GENERATED ALWAYS AS (EXTRACT(EPOCH FROM (woke_at - slept_at)) / 3600.0) STORED,
  quality text NOT NULL DEFAULT 'medium' CHECK (quality IN ('good', 'medium', 'bad')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, sleep_date)
);

ALTER TABLE public.sleep_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own sleep logs" ON public.sleep_logs
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins read all sleep logs" ON public.sleep_logs
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
