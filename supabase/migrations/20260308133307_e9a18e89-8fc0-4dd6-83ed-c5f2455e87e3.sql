
-- Add photo_url column to meals table for meal photos
ALTER TABLE public.meals ADD COLUMN IF NOT EXISTS photo_url text DEFAULT NULL;

-- Delete lessons of the capcut course
DELETE FROM public.lessons WHERE course_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

-- Delete enrollments of the capcut course
DELETE FROM public.enrollments WHERE course_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

-- Delete the capcut course itself
DELETE FROM public.courses WHERE id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

-- Create meal-photos storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('meal-photos', 'meal-photos', true) ON CONFLICT (id) DO NOTHING;

-- RLS for meal-photos bucket
CREATE POLICY "Users upload own meal photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'meal-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Anyone can view meal photos" ON storage.objects FOR SELECT USING (bucket_id = 'meal-photos');
CREATE POLICY "Users delete own meal photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'meal-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
