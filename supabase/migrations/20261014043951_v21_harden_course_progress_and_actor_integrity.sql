
-- A learner can only update progress for a lesson that belongs to that learner's enrollment.
DROP POLICY IF EXISTS course_lesson_progress_update ON public.course_lesson_progress;
CREATE POLICY course_lesson_progress_update ON public.course_lesson_progress
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND EXISTS (
    SELECT 1
    FROM public.course_enrollments e
    JOIN public.course_lessons l
      ON l.id = course_lesson_progress.lesson_id
     AND l.course_id = e.course_id
     AND l.tenant_id = e.tenant_id
    WHERE e.id = course_lesson_progress.enrollment_id
      AND e.tenant_id = course_lesson_progress.tenant_id
      AND e.person_id = public.current_person_id()
  )
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND EXISTS (
    SELECT 1
    FROM public.course_enrollments e
    JOIN public.course_lessons l
      ON l.id = course_lesson_progress.lesson_id
     AND l.course_id = e.course_id
     AND l.tenant_id = e.tenant_id
    WHERE e.id = course_lesson_progress.enrollment_id
      AND e.tenant_id = course_lesson_progress.tenant_id
      AND e.person_id = public.current_person_id()
  )
);

-- If an enrollment references a candidate, the candidate and person must match.
ALTER TABLE public.course_enrollments
  DROP CONSTRAINT IF EXISTS course_enrollments_candidate_tenant_fkey;
ALTER TABLE public.course_enrollments
  ADD CONSTRAINT course_enrollments_candidate_person_tenant_fkey
  FOREIGN KEY (candidate_id, person_id, tenant_id)
  REFERENCES public.candidates(id, person_id, tenant_id)
  ON DELETE SET NULL (candidate_id);

CREATE OR REPLACE FUNCTION public.sync_application_context()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_candidate_tenant uuid;
  v_candidate_person uuid;
  v_job_tenant uuid;
  v_process_tenant uuid;
  v_process_candidate uuid;
  v_process_job uuid;
  v_stage_process uuid;
  v_actor_person uuid;
BEGIN
  SELECT c.tenant_id, c.person_id
    INTO v_candidate_tenant, v_candidate_person
  FROM public.candidates c
  WHERE c.id = NEW.candidate_id;

  IF v_candidate_tenant IS NULL OR v_candidate_person IS NULL THEN
    RAISE EXCEPTION 'application candidate is invalid';
  END IF;

  SELECT j.tenant_id INTO v_job_tenant
  FROM public.jobs j WHERE j.id = NEW.job_id;

  IF v_job_tenant IS NULL OR v_job_tenant <> v_candidate_tenant THEN
    RAISE EXCEPTION 'application candidate and job must belong to the same tenant';
  END IF;

  IF NEW.tenant_id IS NOT NULL AND NEW.tenant_id <> v_candidate_tenant THEN
    RAISE EXCEPTION 'application tenant does not match candidate tenant';
  END IF;
  NEW.tenant_id := v_candidate_tenant;

  IF NEW.person_id IS NOT NULL AND NEW.person_id <> v_candidate_person THEN
    RAISE EXCEPTION 'application person_id must match candidate person';
  END IF;
  NEW.person_id := v_candidate_person;

  IF NEW.process_id IS NOT NULL THEN
    SELECT rp.tenant_id, rp.candidate_id, rp.job_id
      INTO v_process_tenant, v_process_candidate, v_process_job
    FROM public.recruitment_processes rp
    WHERE rp.id = NEW.process_id;

    IF v_process_tenant IS DISTINCT FROM v_candidate_tenant
       OR v_process_candidate IS DISTINCT FROM NEW.candidate_id
       OR v_process_job IS DISTINCT FROM NEW.job_id THEN
      RAISE EXCEPTION 'application process must match candidate, job and tenant';
    END IF;
  END IF;

  IF NEW.current_stage_id IS NOT NULL THEN
    SELECT rs.recruitment_process_id INTO v_stage_process
    FROM public.recruitment_stages rs
    WHERE rs.id = NEW.current_stage_id;

    IF NEW.process_id IS NULL OR v_stage_process IS DISTINCT FROM NEW.process_id THEN
      RAISE EXCEPTION 'application stage must belong to its recruitment process';
    END IF;
  END IF;

  IF auth.uid() IS NOT NULL THEN
    SELECT p.id INTO v_actor_person FROM public.people p WHERE p.auth_user_id = auth.uid();
    NEW.created_by := CASE WHEN TG_OP='INSERT' THEN v_actor_person ELSE NEW.created_by END;
    NEW.updated_by := v_actor_person;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.last_activity_at := COALESCE(NEW.last_activity_at, now());
  ELSIF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.current_stage_id IS DISTINCT FROM OLD.current_stage_id
     OR NEW.process_id IS DISTINCT FROM OLD.process_id THEN
    NEW.last_activity_at := now();
  END IF;

  RETURN NEW;
END;
$function$;
