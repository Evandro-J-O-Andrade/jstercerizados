
-- Canonical status vocabulary follows the Recruitment module contract.
ALTER TABLE public.applications ALTER COLUMN status SET DEFAULT 'applied';
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid='public.applications'::regclass
      AND conname='applications_status_canonical_chk'
  ) THEN
    ALTER TABLE public.applications
      ADD CONSTRAINT applications_status_canonical_chk
      CHECK (status IN ('applied','screening','interview_scheduled','interviewed','offer_sent','hired','rejected','withdrawn'));
  END IF;
END $$;

DROP POLICY IF EXISTS applications_self_update ON public.applications;
CREATE POLICY applications_self_update ON public.applications
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.candidates c
    WHERE c.id = applications.candidate_id
      AND public.is_tenant_member(c.tenant_id)
      AND (
        c.person_id = public.current_person_id()
        OR public.user_has_permission(auth.uid(),'applications','update',c.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','advance',c.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','reject',c.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','interview',c.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','approve',c.tenant_id)
      )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.candidates c
    WHERE c.id = applications.candidate_id
      AND public.is_tenant_member(c.tenant_id)
      AND (
        c.person_id = public.current_person_id()
        OR public.user_has_permission(auth.uid(),'applications','update',c.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','advance',c.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','reject',c.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','interview',c.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','approve',c.tenant_id)
      )
  )
);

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
  v_admin boolean := false;
  v_owner boolean := false;
  v_can_update boolean := false;
  v_can_advance boolean := false;
  v_can_reject boolean := false;
  v_can_interview boolean := false;
  v_can_approve boolean := false;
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
    IF v_actor_person IS NULL THEN
      RAISE EXCEPTION 'authenticated user has no canonical people identity';
    END IF;

    v_admin := public.is_admin_master() OR public.can_manage_role_assignment(v_candidate_tenant);
    v_owner := v_actor_person = v_candidate_person;
    v_can_update := public.user_has_permission(auth.uid(),'applications','update',v_candidate_tenant);
    v_can_advance := public.user_has_permission(auth.uid(),'applications','advance',v_candidate_tenant);
    v_can_reject := public.user_has_permission(auth.uid(),'applications','reject',v_candidate_tenant);
    v_can_interview := public.user_has_permission(auth.uid(),'applications','interview',v_candidate_tenant);
    v_can_approve := public.user_has_permission(auth.uid(),'applications','approve',v_candidate_tenant);

    IF TG_OP='INSERT' THEN
      -- All authenticated applications start in the canonical applied state.
      -- Candidate-side submission cannot set recruiter-controlled pipeline fields.
      NEW.status := 'applied';
      NEW.process_id := NULL;
      NEW.current_stage_id := NULL;
      NEW.screening_score := NULL;
      NEW.screening_notes := NULL;
      NEW.recruiter_notes := NULL;
      NEW.rejected_at := NULL;
      NEW.rejection_reason := NULL;
      NEW.hired_at := NULL;
      IF v_owner AND NOT v_can_update THEN
        NEW.referred_by := NULL;
      END IF;
      NEW.created_by := v_actor_person;
      NEW.updated_by := v_actor_person;
    ELSE
      IF NOT v_admin THEN
        IF v_owner AND NOT (v_can_update OR v_can_advance OR v_can_reject OR v_can_interview OR v_can_approve) THEN
          -- A candidate may withdraw their own application or edit only the cover letter.
          IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'withdrawn' THEN
            RAISE EXCEPTION 'candidate may only withdraw their own application';
          END IF;
          IF NEW.process_id IS DISTINCT FROM OLD.process_id
             OR NEW.current_stage_id IS DISTINCT FROM OLD.current_stage_id
             OR NEW.screening_score IS DISTINCT FROM OLD.screening_score
             OR NEW.screening_notes IS DISTINCT FROM OLD.screening_notes
             OR NEW.recruiter_notes IS DISTINCT FROM OLD.recruiter_notes
             OR NEW.rejected_at IS DISTINCT FROM OLD.rejected_at
             OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
             OR NEW.hired_at IS DISTINCT FROM OLD.hired_at
             OR NEW.source IS DISTINCT FROM OLD.source
             OR NEW.referral_source IS DISTINCT FROM OLD.referral_source
             OR NEW.referred_by IS DISTINCT FROM OLD.referred_by
             OR NEW.metadata IS DISTINCT FROM OLD.metadata
             OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
             OR NEW.person_id IS DISTINCT FROM OLD.person_id
             OR NEW.candidate_id IS DISTINCT FROM OLD.candidate_id
             OR NEW.job_id IS DISTINCT FROM OLD.job_id
             OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
            RAISE EXCEPTION 'candidate cannot edit recruiter-controlled application fields';
          END IF;
        ELSE
          IF NEW.status IS DISTINCT FROM OLD.status THEN
            IF NEW.status='rejected' AND NOT (v_can_reject OR v_can_update) THEN
              RAISE EXCEPTION 'missing applications.reject permission';
            ELSIF NEW.status='hired' AND NOT (v_can_approve OR v_can_update) THEN
              RAISE EXCEPTION 'missing applications.approve permission';
            ELSIF NEW.status IN ('interview_scheduled','interviewed','offer_sent')
              AND NOT (v_can_interview OR v_can_advance OR v_can_update) THEN
              RAISE EXCEPTION 'missing applications.interview or applications.advance permission';
            ELSIF NEW.status IN ('screening','applied','withdrawn')
              AND NOT (v_can_advance OR v_can_update OR (v_owner AND NEW.status='withdrawn')) THEN
              RAISE EXCEPTION 'missing applications.advance permission';
            END IF;
          END IF;

          IF (NEW.process_id IS DISTINCT FROM OLD.process_id
              OR NEW.current_stage_id IS DISTINCT FROM OLD.current_stage_id)
             AND NOT (v_can_advance OR v_can_update) THEN
            RAISE EXCEPTION 'missing applications.advance permission';
          END IF;

          IF (NEW.screening_score IS DISTINCT FROM OLD.screening_score
              OR NEW.screening_notes IS DISTINCT FROM OLD.screening_notes
              OR NEW.recruiter_notes IS DISTINCT FROM OLD.recruiter_notes
              OR NEW.source IS DISTINCT FROM OLD.source
              OR NEW.referral_source IS DISTINCT FROM OLD.referral_source
              OR NEW.referred_by IS DISTINCT FROM OLD.referred_by
              OR NEW.metadata IS DISTINCT FROM OLD.metadata)
             AND NOT v_can_update THEN
            RAISE EXCEPTION 'missing applications.update permission';
          END IF;

          IF (NEW.rejected_at IS DISTINCT FROM OLD.rejected_at
              OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason)
             AND NOT (v_can_reject OR v_can_update) THEN
            RAISE EXCEPTION 'missing applications.reject permission';
          END IF;

          IF NEW.hired_at IS DISTINCT FROM OLD.hired_at
             AND NOT (v_can_approve OR v_can_update) THEN
            RAISE EXCEPTION 'missing applications.approve permission';
          END IF;

          IF (NEW.cover_letter IS DISTINCT FROM OLD.cover_letter)
             AND NOT (v_can_update OR v_owner) THEN
            RAISE EXCEPTION 'missing applications.update permission';
          END IF;
        END IF;
      END IF;

      NEW.updated_by := v_actor_person;
    END IF;
  END IF;

  IF TG_OP='INSERT' THEN
    NEW.last_activity_at := COALESCE(NEW.last_activity_at, now());
  ELSIF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.current_stage_id IS DISTINCT FROM OLD.current_stage_id
     OR NEW.process_id IS DISTINCT FROM OLD.process_id THEN
    NEW.last_activity_at := now();
  END IF;

  RETURN NEW;
END;
$function$;

DROP POLICY IF EXISTS application_status_history_member_read ON public.application_status_history;
CREATE POLICY application_status_history_member_read ON public.application_status_history
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.applications a
    JOIN public.candidates c ON c.id=a.candidate_id
    WHERE a.id=application_status_history.application_id
      AND public.is_tenant_member(c.tenant_id)
      AND (
        c.person_id=public.current_person_id()
        OR public.user_has_permission(auth.uid(),'applications','read',c.tenant_id)
        OR public.is_admin_master()
        OR public.can_manage_role_assignment(c.tenant_id)
      )
  )
);
