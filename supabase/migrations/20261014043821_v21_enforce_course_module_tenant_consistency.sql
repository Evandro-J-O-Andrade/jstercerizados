
-- Composite tenant keys prevent valid UUIDs from being linked across tenants.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.companies'::regclass AND conname='companies_id_tenant_key') THEN
    ALTER TABLE public.companies ADD CONSTRAINT companies_id_tenant_key UNIQUE (id, tenant_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.candidates'::regclass AND conname='candidates_id_tenant_key') THEN
    ALTER TABLE public.candidates ADD CONSTRAINT candidates_id_tenant_key UNIQUE (id, tenant_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.course_providers'::regclass AND conname='course_providers_id_tenant_key') THEN
    ALTER TABLE public.course_providers ADD CONSTRAINT course_providers_id_tenant_key UNIQUE (id, tenant_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.courses'::regclass AND conname='courses_id_tenant_key') THEN
    ALTER TABLE public.courses ADD CONSTRAINT courses_id_tenant_key UNIQUE (id, tenant_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.course_lessons'::regclass AND conname='course_lessons_id_tenant_key') THEN
    ALTER TABLE public.course_lessons ADD CONSTRAINT course_lessons_id_tenant_key UNIQUE (id, tenant_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.course_enrollments'::regclass AND conname='course_enrollments_id_tenant_key') THEN
    ALTER TABLE public.course_enrollments ADD CONSTRAINT course_enrollments_id_tenant_key UNIQUE (id, tenant_id);
  END IF;
END $$;

ALTER TABLE public.course_providers
  DROP CONSTRAINT IF EXISTS course_providers_company_id_fkey;
ALTER TABLE public.course_providers
  ADD CONSTRAINT course_providers_company_tenant_fkey
  FOREIGN KEY (company_id, tenant_id)
  REFERENCES public.companies(id, tenant_id)
  ON DELETE SET NULL (company_id);

ALTER TABLE public.courses
  DROP CONSTRAINT IF EXISTS courses_provider_id_fkey;
ALTER TABLE public.courses
  ADD CONSTRAINT courses_provider_tenant_fkey
  FOREIGN KEY (provider_id, tenant_id)
  REFERENCES public.course_providers(id, tenant_id)
  ON DELETE SET NULL (provider_id);

ALTER TABLE public.course_lessons
  DROP CONSTRAINT IF EXISTS course_lessons_course_id_fkey;
ALTER TABLE public.course_lessons
  ADD CONSTRAINT course_lessons_course_tenant_fkey
  FOREIGN KEY (course_id, tenant_id)
  REFERENCES public.courses(id, tenant_id)
  ON DELETE CASCADE;

ALTER TABLE public.course_enrollments
  DROP CONSTRAINT IF EXISTS course_enrollments_course_id_fkey;
ALTER TABLE public.course_enrollments
  ADD CONSTRAINT course_enrollments_course_tenant_fkey
  FOREIGN KEY (course_id, tenant_id)
  REFERENCES public.courses(id, tenant_id)
  ON DELETE CASCADE;

ALTER TABLE public.course_enrollments
  DROP CONSTRAINT IF EXISTS course_enrollments_candidate_id_fkey;
ALTER TABLE public.course_enrollments
  ADD CONSTRAINT course_enrollments_candidate_tenant_fkey
  FOREIGN KEY (candidate_id, tenant_id)
  REFERENCES public.candidates(id, tenant_id)
  ON DELETE SET NULL (candidate_id);

ALTER TABLE public.course_enrollments
  ADD CONSTRAINT course_enrollments_person_tenant_fkey
  FOREIGN KEY (person_id, tenant_id)
  REFERENCES public.tenant_memberships(person_id, tenant_id)
  ON DELETE RESTRICT;

ALTER TABLE public.course_lesson_progress
  DROP CONSTRAINT IF EXISTS course_lesson_progress_enrollment_id_fkey;
ALTER TABLE public.course_lesson_progress
  ADD CONSTRAINT course_lesson_progress_enrollment_tenant_fkey
  FOREIGN KEY (enrollment_id, tenant_id)
  REFERENCES public.course_enrollments(id, tenant_id)
  ON DELETE CASCADE;

ALTER TABLE public.course_lesson_progress
  DROP CONSTRAINT IF EXISTS course_lesson_progress_lesson_id_fkey;
ALTER TABLE public.course_lesson_progress
  ADD CONSTRAINT course_lesson_progress_lesson_tenant_fkey
  FOREIGN KEY (lesson_id, tenant_id)
  REFERENCES public.course_lessons(id, tenant_id)
  ON DELETE CASCADE;
