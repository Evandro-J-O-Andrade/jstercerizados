
CREATE OR REPLACE FUNCTION public.protect_application_identity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
BEGIN
  IF NEW.candidate_id IS DISTINCT FROM OLD.candidate_id
     OR NEW.job_id IS DISTINCT FROM OLD.job_id
     OR NEW.applied_at IS DISTINCT FROM OLD.applied_at
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'application identity and creation metadata are immutable; create a new application instead';
  END IF;

  -- The server, not the client, owns activity timestamps.
  NEW.last_activity_at := now();
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.protect_application_identity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS applications_protect_identity ON public.applications;
CREATE TRIGGER applications_protect_identity
BEFORE UPDATE ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.protect_application_identity();
