
CREATE INDEX IF NOT EXISTS idx_course_enrollments_person_id ON public.course_enrollments(person_id);
CREATE INDEX IF NOT EXISTS idx_course_providers_created_by ON public.course_providers(created_by);
CREATE INDEX IF NOT EXISTS idx_courses_created_by ON public.courses(created_by);
CREATE INDEX IF NOT EXISTS idx_course_lessons_created_by ON public.course_lessons(created_by);
