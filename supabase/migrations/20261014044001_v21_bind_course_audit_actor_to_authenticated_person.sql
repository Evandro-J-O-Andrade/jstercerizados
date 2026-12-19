
CREATE OR REPLACE FUNCTION public.set_course_audit_actor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_actor_person uuid;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    SELECT p.id INTO v_actor_person
    FROM public.people p
    WHERE p.auth_user_id = auth.uid();

    IF v_actor_person IS NULL THEN
      RAISE EXCEPTION 'authenticated user has no canonical people identity';
    END IF;

    NEW.created_by := v_actor_person;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.set_course_audit_actor() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS course_providers_set_audit_actor ON public.course_providers;
CREATE TRIGGER course_providers_set_audit_actor
BEFORE INSERT ON public.course_providers
FOR EACH ROW EXECUTE FUNCTION public.set_course_audit_actor();

DROP TRIGGER IF EXISTS courses_set_audit_actor ON public.courses;
CREATE TRIGGER courses_set_audit_actor
BEFORE INSERT ON public.courses
FOR EACH ROW EXECUTE FUNCTION public.set_course_audit_actor();

DROP TRIGGER IF EXISTS course_lessons_set_audit_actor ON public.course_lessons;
CREATE TRIGGER course_lessons_set_audit_actor
BEFORE INSERT ON public.course_lessons
FOR EACH ROW EXECUTE FUNCTION public.set_course_audit_actor();
