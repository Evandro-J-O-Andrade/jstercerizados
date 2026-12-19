
-- Status history is system-generated so a client cannot forge an arbitrary hiring outcome.
CREATE OR REPLACE FUNCTION public.log_application_status_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_actor uuid;
  v_metadata jsonb;
BEGIN
  IF TG_OP='INSERT' THEN
    v_actor := NEW.created_by;
    v_metadata := jsonb_build_object(
      'event','application_created',
      'source',NEW.source,
      'process_id',NEW.process_id,
      'stage_id',NEW.current_stage_id
    );
    INSERT INTO public.application_status_history(application_id,status,actor_person_id,metadata)
    VALUES (NEW.id,NEW.status,v_actor,v_metadata);
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    v_actor := NEW.updated_by;
    v_metadata := jsonb_build_object(
      'event','application_status_changed',
      'previous_status',OLD.status,
      'new_status',NEW.status,
      'process_id',NEW.process_id,
      'stage_id',NEW.current_stage_id,
      'rejection_reason',NEW.rejection_reason
    );
    INSERT INTO public.application_status_history(application_id,status,actor_person_id,metadata)
    VALUES (NEW.id,NEW.status,v_actor,v_metadata);
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.log_application_status_history() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS applications_status_history_on_insert ON public.applications;
CREATE TRIGGER applications_status_history_on_insert
AFTER INSERT ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.log_application_status_history();

DROP TRIGGER IF EXISTS applications_status_history_on_status_change ON public.applications;
CREATE TRIGGER applications_status_history_on_status_change
AFTER UPDATE OF status ON public.applications
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION public.log_application_status_history();

CREATE INDEX IF NOT EXISTS idx_application_status_history_actor_person_id
  ON public.application_status_history(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_application_status_history_changed_at
  ON public.application_status_history(changed_at DESC);
