
-- Allow all authenticated users to see published courses (not just enrolled)
DROP POLICY IF EXISTS "Students see enrolled published courses" ON public.courses;
CREATE POLICY "Authenticated see published courses"
  ON public.courses
  FOR SELECT
  TO authenticated
  USING (published = true);

-- Allow all authenticated users to see preview lessons of published courses
DROP POLICY IF EXISTS "Students see lessons of enrolled courses" ON public.lessons;
CREATE POLICY "Enrolled students see all lessons"
  ON public.lessons
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      WHERE e.user_id = auth.uid()
        AND e.course_id = lessons.course_id
        AND c.published = true
    )
  );

CREATE POLICY "Anyone sees preview lessons of published courses"
  ON public.lessons
  FOR SELECT
  TO authenticated
  USING (
    is_preview = true
    AND EXISTS (
      SELECT 1 FROM courses c
      WHERE c.id = lessons.course_id
        AND c.published = true
    )
  );
