-- App settings table (key-value store for admin configurations)
CREATE TABLE public.app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Only admins can manage settings
CREATE POLICY "Admins manage settings" ON public.app_settings
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Anyone authenticated can read settings (edge functions need this)
CREATE POLICY "Authenticated read settings" ON public.app_settings
  FOR SELECT USING (true);

-- Insert default cleanup setting (disabled = 0)
INSERT INTO public.app_settings (key, value, description)
VALUES ('cleanup_retention_days', '0', 'Dias para manter posts da comunidade. 0 = desativado (manter para sempre)');