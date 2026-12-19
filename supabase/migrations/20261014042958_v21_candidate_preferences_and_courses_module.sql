
-- CHECK BOULER 24h / V2.1
-- Canonical tables for candidate preferences and the distinct course/LMS domain.
-- Every table is tenant-scoped, RLS-enabled, and private by default.

CREATE TABLE IF NOT EXISTS public.candidate_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL UNIQUE REFERENCES public.candidates(id) ON DELETE CASCADE,
  desired_roles text[] NOT NULL DEFAULT '{}',
  desired_locations text[] NOT NULL DEFAULT '{}',
  salary_min numeric(12,2),
  salary_max numeric(12,2),
  contract_types text[] NOT NULL DEFAULT '{}',
  shifts text[] NOT NULL DEFAULT '{}',
  work_modes text[] NOT NULL DEFAULT '{}',
  max_distance_km integer,
  available_from date,
  matching_enabled boolean NOT NULL DEFAULT true,
  receive_match_alerts boolean NOT NULL DEFAULT true,
  last_match_at timestamptz,
  last_match_version text,
  preferences_version text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT candidate_preferences_salary_range_chk
    CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max),
  CONSTRAINT candidate_preferences_distance_chk
    CHECK (max_distance_km IS NULL OR max_distance_km >= 0)
);

CREATE TABLE IF NOT EXISTS public.course_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  name text NOT NULL,
  provider_type text NOT NULL DEFAULT 'organization'
    CHECK (provider_type IN ('organization','instructor','platform','internal')),
  contact_name text,
  contact_email text,
  contact_phone text,
  website_url text,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','inactive','archived')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.people(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT course_providers_tenant_name_key UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  provider_id uuid REFERENCES public.course_providers(id) ON DELETE SET NULL,
  slug text NOT NULL,
  title text NOT NULL,
  summary text,
  description text,
  workload_hours numeric(8,2),
  modality text NOT NULL DEFAULT 'online'
    CHECK (modality IN ('online','in_person','hybrid','self_paced')),
  level text,
  language_code text NOT NULL DEFAULT 'pt-BR',
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','published','archived')),
  price_amount numeric(12,2),
  currency_code char(3) NOT NULL DEFAULT 'BRL',
  thumbnail_url text,
  published_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.people(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT courses_tenant_slug_key UNIQUE (tenant_id, slug),
  CONSTRAINT courses_workload_chk CHECK (workload_hours IS NULL OR workload_hours >= 0),
  CONSTRAINT courses_price_chk CHECK (price_amount IS NULL OR price_amount >= 0)
);

CREATE TABLE IF NOT EXISTS public.course_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  summary text,
  content text,
  video_url text,
  materials jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  duration_minutes integer,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','published','archived')),
  is_preview boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_by uuid REFERENCES public.people(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT course_lessons_course_slug_key UNIQUE (course_id, slug),
  CONSTRAINT course_lessons_duration_chk CHECK (duration_minutes IS NULL OR duration_minutes >= 0)
);

CREATE TABLE IF NOT EXISTS public.course_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.people(id) ON DELETE CASCADE,
  candidate_id uuid REFERENCES public.candidates(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'enrolled'
    CHECK (status IN ('enrolled','in_progress','completed','cancelled','suspended')),
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  completed_at timestamptz,
  progress_percent numeric(5,2) NOT NULL DEFAULT 0,
  last_accessed_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT course_enrollments_course_person_key UNIQUE (course_id, person_id),
  CONSTRAINT course_enrollments_progress_chk CHECK (progress_percent >= 0 AND progress_percent <= 100)
);

CREATE TABLE IF NOT EXISTS public.course_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  enrollment_id uuid NOT NULL REFERENCES public.course_enrollments(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started','in_progress','completed')),
  progress_seconds integer NOT NULL DEFAULT 0,
  started_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT course_lesson_progress_enrollment_lesson_key UNIQUE (enrollment_id, lesson_id),
  CONSTRAINT course_lesson_progress_seconds_chk CHECK (progress_seconds >= 0)
);

-- Indexes for module lookups and FK joins.
CREATE INDEX IF NOT EXISTS idx_candidate_preferences_candidate_id
  ON public.candidate_preferences(candidate_id);
CREATE INDEX IF NOT EXISTS idx_course_providers_tenant_status
  ON public.course_providers(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_course_providers_company_id
  ON public.course_providers(company_id);
CREATE INDEX IF NOT EXISTS idx_courses_tenant_status_published
  ON public.courses(tenant_id, status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_courses_provider_id
  ON public.courses(provider_id);
CREATE INDEX IF NOT EXISTS idx_course_lessons_tenant_course_status_order
  ON public.course_lessons(tenant_id, course_id, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_tenant_person_status
  ON public.course_enrollments(tenant_id, person_id, status);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_course_id
  ON public.course_enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_candidate_id
  ON public.course_enrollments(candidate_id);
CREATE INDEX IF NOT EXISTS idx_course_lesson_progress_tenant_enrollment
  ON public.course_lesson_progress(tenant_id, enrollment_id);
CREATE INDEX IF NOT EXISTS idx_course_lesson_progress_lesson_id
  ON public.course_lesson_progress(lesson_id);

-- Explicit grants; no TRUNCATE, REFERENCES, TRIGGER, or MAINTAIN for app roles.
REVOKE ALL ON TABLE public.candidate_preferences, public.course_providers, public.courses,
  public.course_lessons, public.course_enrollments, public.course_lesson_progress
  FROM anon, authenticated, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.candidate_preferences, public.course_providers,
  public.courses, public.course_lessons, public.course_enrollments, public.course_lesson_progress
  TO authenticated;

ALTER TABLE public.candidate_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_lesson_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS candidate_preferences_read ON public.candidate_preferences;
CREATE POLICY candidate_preferences_read ON public.candidate_preferences
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.candidates c
    WHERE c.id = candidate_preferences.candidate_id
      AND public.is_tenant_member(c.tenant_id)
      AND (c.person_id = public.current_person_id()
        OR public.user_has_permission(auth.uid(), 'candidates', 'read', c.tenant_id))
  )
);

DROP POLICY IF EXISTS candidate_preferences_insert ON public.candidate_preferences;
CREATE POLICY candidate_preferences_insert ON public.candidate_preferences
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.candidates c
    WHERE c.id = candidate_preferences.candidate_id
      AND public.is_tenant_member(c.tenant_id)
      AND (c.person_id = public.current_person_id()
        OR public.user_has_permission(auth.uid(), 'candidates', 'create', c.tenant_id))
  )
);

DROP POLICY IF EXISTS candidate_preferences_update ON public.candidate_preferences;
CREATE POLICY candidate_preferences_update ON public.candidate_preferences
FOR UPDATE TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.candidates c
    WHERE c.id = candidate_preferences.candidate_id
      AND public.is_tenant_member(c.tenant_id)
      AND (c.person_id = public.current_person_id()
        OR public.user_has_permission(auth.uid(), 'candidates', 'update', c.tenant_id))
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.candidates c
    WHERE c.id = candidate_preferences.candidate_id
      AND public.is_tenant_member(c.tenant_id)
      AND (c.person_id = public.current_person_id()
        OR public.user_has_permission(auth.uid(), 'candidates', 'update', c.tenant_id))
  )
);

DROP POLICY IF EXISTS candidate_preferences_delete ON public.candidate_preferences;
CREATE POLICY candidate_preferences_delete ON public.candidate_preferences
FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.candidates c
    WHERE c.id = candidate_preferences.candidate_id
      AND public.is_tenant_member(c.tenant_id)
      AND public.user_has_permission(auth.uid(), 'candidates', 'delete', c.tenant_id)
  )
);

DROP POLICY IF EXISTS course_providers_read ON public.course_providers;
CREATE POLICY course_providers_read ON public.course_providers
FOR SELECT TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'read', tenant_id)
);
DROP POLICY IF EXISTS course_providers_insert ON public.course_providers;
CREATE POLICY course_providers_insert ON public.course_providers
FOR INSERT TO authenticated WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'create', tenant_id)
);
DROP POLICY IF EXISTS course_providers_update ON public.course_providers;
CREATE POLICY course_providers_update ON public.course_providers
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'update', tenant_id)
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'update', tenant_id)
);
DROP POLICY IF EXISTS course_providers_delete ON public.course_providers;
CREATE POLICY course_providers_delete ON public.course_providers
FOR DELETE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'delete', tenant_id)
);

DROP POLICY IF EXISTS courses_read ON public.courses;
CREATE POLICY courses_read ON public.courses
FOR SELECT TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND (status = 'published'
    OR public.user_has_permission(auth.uid(), 'courses', 'read', tenant_id))
);
DROP POLICY IF EXISTS courses_insert ON public.courses;
CREATE POLICY courses_insert ON public.courses
FOR INSERT TO authenticated WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'create', tenant_id)
);
DROP POLICY IF EXISTS courses_update ON public.courses;
CREATE POLICY courses_update ON public.courses
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'update', tenant_id)
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'update', tenant_id)
);
DROP POLICY IF EXISTS courses_delete ON public.courses;
CREATE POLICY courses_delete ON public.courses
FOR DELETE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'delete', tenant_id)
);

DROP POLICY IF EXISTS course_lessons_read ON public.course_lessons;
CREATE POLICY course_lessons_read ON public.course_lessons
FOR SELECT TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = course_lessons.course_id
      AND c.tenant_id = course_lessons.tenant_id
      AND (c.status = 'published' AND course_lessons.status = 'published'
        OR public.user_has_permission(auth.uid(), 'courses', 'read', course_lessons.tenant_id))
  )
);
DROP POLICY IF EXISTS course_lessons_insert ON public.course_lessons;
CREATE POLICY course_lessons_insert ON public.course_lessons
FOR INSERT TO authenticated WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'create', tenant_id)
  AND EXISTS (SELECT 1 FROM public.courses c
    WHERE c.id = course_lessons.course_id AND c.tenant_id = course_lessons.tenant_id)
);
DROP POLICY IF EXISTS course_lessons_update ON public.course_lessons;
CREATE POLICY course_lessons_update ON public.course_lessons
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'update', tenant_id)
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'update', tenant_id)
  AND EXISTS (SELECT 1 FROM public.courses c
    WHERE c.id = course_lessons.course_id AND c.tenant_id = course_lessons.tenant_id)
);
DROP POLICY IF EXISTS course_lessons_delete ON public.course_lessons;
CREATE POLICY course_lessons_delete ON public.course_lessons
FOR DELETE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'delete', tenant_id)
);

DROP POLICY IF EXISTS course_enrollments_read ON public.course_enrollments;
CREATE POLICY course_enrollments_read ON public.course_enrollments
FOR SELECT TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND (person_id = public.current_person_id()
    OR public.user_has_permission(auth.uid(), 'courses', 'read', tenant_id))
);
DROP POLICY IF EXISTS course_enrollments_insert ON public.course_enrollments;
CREATE POLICY course_enrollments_insert ON public.course_enrollments
FOR INSERT TO authenticated WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND EXISTS (SELECT 1 FROM public.courses c
    WHERE c.id = course_enrollments.course_id
      AND c.tenant_id = course_enrollments.tenant_id
      AND c.status = 'published')
  AND (
    (person_id = public.current_person_id()
      AND (candidate_id IS NULL OR EXISTS (
        SELECT 1 FROM public.candidates ca
        WHERE ca.id = course_enrollments.candidate_id
          AND ca.person_id = public.current_person_id()
          AND ca.tenant_id = course_enrollments.tenant_id
      )))
    OR public.user_has_permission(auth.uid(), 'courses', 'enroll', tenant_id)
    OR public.user_has_permission(auth.uid(), 'courses', 'create', tenant_id)
  )
);
DROP POLICY IF EXISTS course_enrollments_update ON public.course_enrollments;
CREATE POLICY course_enrollments_update ON public.course_enrollments
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'update', tenant_id)
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'update', tenant_id)
);
DROP POLICY IF EXISTS course_enrollments_delete ON public.course_enrollments;
CREATE POLICY course_enrollments_delete ON public.course_enrollments
FOR DELETE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'delete', tenant_id)
);

DROP POLICY IF EXISTS course_lesson_progress_read ON public.course_lesson_progress;
CREATE POLICY course_lesson_progress_read ON public.course_lesson_progress
FOR SELECT TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND EXISTS (SELECT 1 FROM public.course_enrollments e
    WHERE e.id = course_lesson_progress.enrollment_id
      AND e.tenant_id = course_lesson_progress.tenant_id
      AND (e.person_id = public.current_person_id()
        OR public.user_has_permission(auth.uid(), 'courses', 'read', course_lesson_progress.tenant_id)))
);
DROP POLICY IF EXISTS course_lesson_progress_insert ON public.course_lesson_progress;
CREATE POLICY course_lesson_progress_insert ON public.course_lesson_progress
FOR INSERT TO authenticated WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND EXISTS (
    SELECT 1 FROM public.course_enrollments e
    JOIN public.course_lessons l ON l.course_id = e.course_id
    WHERE e.id = course_lesson_progress.enrollment_id
      AND e.tenant_id = course_lesson_progress.tenant_id
      AND l.id = course_lesson_progress.lesson_id
      AND l.tenant_id = course_lesson_progress.tenant_id
      AND e.person_id = public.current_person_id()
      AND l.status = 'published'
  )
);
DROP POLICY IF EXISTS course_lesson_progress_update ON public.course_lesson_progress;
CREATE POLICY course_lesson_progress_update ON public.course_lesson_progress
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND EXISTS (SELECT 1 FROM public.course_enrollments e
    WHERE e.id = course_lesson_progress.enrollment_id
      AND e.tenant_id = course_lesson_progress.tenant_id
      AND e.person_id = public.current_person_id())
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND EXISTS (SELECT 1 FROM public.course_enrollments e
    WHERE e.id = course_lesson_progress.enrollment_id
      AND e.tenant_id = course_lesson_progress.tenant_id
      AND e.person_id = public.current_person_id())
);
DROP POLICY IF EXISTS course_lesson_progress_delete ON public.course_lesson_progress;
CREATE POLICY course_lesson_progress_delete ON public.course_lesson_progress
FOR DELETE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND public.user_has_permission(auth.uid(), 'courses', 'delete', tenant_id)
);

-- Maintain timestamps using the canonical shared trigger.
DROP TRIGGER IF EXISTS candidate_preferences_set_updated_at ON public.candidate_preferences;
CREATE TRIGGER candidate_preferences_set_updated_at BEFORE UPDATE ON public.candidate_preferences
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS course_providers_set_updated_at ON public.course_providers;
CREATE TRIGGER course_providers_set_updated_at BEFORE UPDATE ON public.course_providers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS courses_set_updated_at ON public.courses;
CREATE TRIGGER courses_set_updated_at BEFORE UPDATE ON public.courses
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS course_lessons_set_updated_at ON public.course_lessons;
CREATE TRIGGER course_lessons_set_updated_at BEFORE UPDATE ON public.course_lessons
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS course_enrollments_set_updated_at ON public.course_enrollments;
CREATE TRIGGER course_enrollments_set_updated_at BEFORE UPDATE ON public.course_enrollments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS course_lesson_progress_set_updated_at ON public.course_lesson_progress;
CREATE TRIGGER course_lesson_progress_set_updated_at BEFORE UPDATE ON public.course_lesson_progress
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
