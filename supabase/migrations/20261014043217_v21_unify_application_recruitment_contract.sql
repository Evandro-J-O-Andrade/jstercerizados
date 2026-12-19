
-- Canonical applications contract shared by Candidate and Recruitment.
-- The current table is empty; enrich it without replacing the shared entity.
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS person_id uuid,
  ADD COLUMN IF NOT EXISTS process_id uuid,
  ADD COLUMN IF NOT EXISTS current_stage_id uuid,
  ADD COLUMN IF NOT EXISTS source text,
  ADD COLUMN IF NOT EXISTS cover_letter text,
  ADD COLUMN IF NOT EXISTS referral_source text,
  ADD COLUMN IF NOT EXISTS referred_by uuid,
  ADD COLUMN IF NOT EXISTS screening_score numeric(5,2),
  ADD COLUMN IF NOT EXISTS screening_notes text,
  ADD COLUMN IF NOT EXISTS recruiter_notes text,
  ADD COLUMN IF NOT EXISTS last_activity_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS rejected_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS hired_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_by uuid;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.applications'::regclass AND conname='applications_person_id_fkey') THEN
    ALTER TABLE public.applications ADD CONSTRAINT applications_person_id_fkey
      FOREIGN KEY (person_id) REFERENCES public.people(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.applications'::regclass AND conname='applications_process_id_fkey') THEN
    ALTER TABLE public.applications ADD CONSTRAINT applications_process_id_fkey
      FOREIGN KEY (process_id) REFERENCES public.recruitment_processes(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.applications'::regclass AND conname='applications_current_stage_id_fkey') THEN
    ALTER TABLE public.applications ADD CONSTRAINT applications_current_stage_id_fkey
      FOREIGN KEY (current_stage_id) REFERENCES public.recruitment_stages(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.applications'::regclass AND conname='applications_referred_by_fkey') THEN
    ALTER TABLE public.applications ADD CONSTRAINT applications_referred_by_fkey
      FOREIGN KEY (referred_by) REFERENCES public.people(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.applications'::regclass AND conname='applications_updated_by_fkey') THEN
    ALTER TABLE public.applications ADD CONSTRAINT applications_updated_by_fkey
      FOREIGN KEY (updated_by) REFERENCES public.people(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.applications'::regclass AND conname='applications_screening_score_chk') THEN
    ALTER TABLE public.applications ADD CONSTRAINT applications_screening_score_chk
      CHECK (screening_score IS NULL OR (screening_score >= 0 AND screening_score <= 100));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.applications'::regclass AND conname='applications_stage_requires_process_chk') THEN
    ALTER TABLE public.applications ADD CONSTRAINT applications_stage_requires_process_chk
      CHECK (current_stage_id IS NULL OR process_id IS NOT NULL);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_applications_tenant_status_applied
  ON public.applications(tenant_id,status,applied_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_person_id
  ON public.applications(person_id);
CREATE INDEX IF NOT EXISTS idx_applications_process_id
  ON public.applications(process_id);
CREATE INDEX IF NOT EXISTS idx_applications_current_stage_id
  ON public.applications(current_stage_id);
CREATE INDEX IF NOT EXISTS idx_applications_referred_by
  ON public.applications(referred_by);
CREATE INDEX IF NOT EXISTS idx_applications_updated_by
  ON public.applications(updated_by);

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

REVOKE EXECUTE ON FUNCTION public.sync_application_context() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS applications_sync_context ON public.applications;
CREATE TRIGGER applications_sync_context
BEFORE INSERT OR UPDATE OF candidate_id, job_id, tenant_id, person_id, process_id, current_stage_id, status
ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.sync_application_context();

-- All current application rows were verified empty before adding the canonical
-- identity/tenant contract. The trigger derives these values for new inserts.
UPDATE public.applications a
SET tenant_id = c.tenant_id,
    person_id = c.person_id,
    last_activity_at = COALESCE(a.last_activity_at,a.applied_at,a.created_at,now())
FROM public.candidates c
WHERE c.id = a.candidate_id
  AND (a.tenant_id IS NULL OR a.person_id IS NULL);

ALTER TABLE public.applications ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE public.applications ALTER COLUMN person_id SET NOT NULL;
