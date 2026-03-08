
-- Add macro and analysis columns to meals table
ALTER TABLE public.meals
  ADD COLUMN IF NOT EXISTS quantity text DEFAULT '',
  ADD COLUMN IF NOT EXISTS meal_time time DEFAULT '12:00',
  ADD COLUMN IF NOT EXISTS notes text DEFAULT '',
  ADD COLUMN IF NOT EXISTS protein numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS carbs numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fat numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fiber numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS processing_level text DEFAULT 'natural' CHECK (processing_level IN ('natural', 'minimally_processed', 'processed', 'ultra_processed')),
  ADD COLUMN IF NOT EXISTS glycemic_impact text DEFAULT 'low' CHECK (glycemic_impact IN ('low', 'moderate', 'high'));
