
CREATE INDEX IF NOT EXISTS idx_course_providers_company_tenant
  ON public.course_providers(company_id,tenant_id);
CREATE INDEX IF NOT EXISTS idx_courses_provider_tenant
  ON public.courses(provider_id,tenant_id);
CREATE INDEX IF NOT EXISTS idx_course_lessons_course_tenant
  ON public.course_lessons(course_id,tenant_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_course_tenant
  ON public.course_enrollments(course_id,tenant_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_person_tenant
  ON public.course_enrollments(person_id,tenant_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_candidate_person_tenant
  ON public.course_enrollments(candidate_id,person_id,tenant_id);
CREATE INDEX IF NOT EXISTS idx_course_lesson_progress_enrollment_tenant
  ON public.course_lesson_progress(enrollment_id,tenant_id);
CREATE INDEX IF NOT EXISTS idx_course_lesson_progress_lesson_tenant
  ON public.course_lesson_progress(lesson_id,tenant_id);
