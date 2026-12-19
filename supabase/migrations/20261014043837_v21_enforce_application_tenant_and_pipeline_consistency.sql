
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.jobs'::regclass AND conname='jobs_id_tenant_key') THEN
    ALTER TABLE public.jobs ADD CONSTRAINT jobs_id_tenant_key UNIQUE (id, tenant_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.candidates'::regclass AND conname='candidates_id_person_tenant_key') THEN
    ALTER TABLE public.candidates ADD CONSTRAINT candidates_id_person_tenant_key UNIQUE (id, person_id, tenant_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.recruitment_processes'::regclass AND conname='recruitment_processes_id_tenant_candidate_job_key') THEN
    ALTER TABLE public.recruitment_processes
      ADD CONSTRAINT recruitment_processes_id_tenant_candidate_job_key
      UNIQUE (id, tenant_id, candidate_id, job_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.recruitment_stages'::regclass AND conname='recruitment_stages_id_process_tenant_key') THEN
    ALTER TABLE public.recruitment_stages
      ADD CONSTRAINT recruitment_stages_id_process_tenant_key
      UNIQUE (id, recruitment_process_id, tenant_id);
  END IF;
END $$;

ALTER TABLE public.applications
  DROP CONSTRAINT IF EXISTS applications_candidate_id_fkey,
  DROP CONSTRAINT IF EXISTS applications_job_id_fkey,
  DROP CONSTRAINT IF EXISTS applications_person_id_fkey,
  DROP CONSTRAINT IF EXISTS applications_process_id_fkey,
  DROP CONSTRAINT IF EXISTS applications_current_stage_id_fkey;

ALTER TABLE public.applications
  ADD CONSTRAINT applications_candidate_person_tenant_fkey
    FOREIGN KEY (candidate_id, person_id, tenant_id)
    REFERENCES public.candidates(id, person_id, tenant_id)
    ON DELETE RESTRICT,
  ADD CONSTRAINT applications_job_tenant_fkey
    FOREIGN KEY (job_id, tenant_id)
    REFERENCES public.jobs(id, tenant_id)
    ON DELETE RESTRICT,
  ADD CONSTRAINT applications_process_tenant_candidate_job_fkey
    FOREIGN KEY (process_id, tenant_id, candidate_id, job_id)
    REFERENCES public.recruitment_processes(id, tenant_id, candidate_id, job_id)
    ON DELETE SET NULL (process_id),
  ADD CONSTRAINT applications_stage_process_tenant_fkey
    FOREIGN KEY (current_stage_id, process_id, tenant_id)
    REFERENCES public.recruitment_stages(id, recruitment_process_id, tenant_id)
    ON DELETE SET NULL (current_stage_id);

CREATE INDEX IF NOT EXISTS idx_applications_candidate_person_tenant
  ON public.applications(candidate_id, person_id, tenant_id);
CREATE INDEX IF NOT EXISTS idx_applications_job_tenant
  ON public.applications(job_id, tenant_id);
CREATE INDEX IF NOT EXISTS idx_applications_process_tenant_candidate_job
  ON public.applications(process_id, tenant_id, candidate_id, job_id);
CREATE INDEX IF NOT EXISTS idx_applications_stage_process_tenant
  ON public.applications(current_stage_id, process_id, tenant_id);
