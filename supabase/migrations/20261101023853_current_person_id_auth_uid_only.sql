
create or replace function public.current_person_id()
returns uuid
language sql
stable
set search_path = pg_catalog, public, auth, pg_temp
as $function$
  select p.id
  from public.people p
  where p.auth_user_id = (select auth.uid())
  limit 1
$function$;
