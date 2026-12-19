
-- Pin search_path on the ten mutable-search_path overloads flagged by Supabase.
-- Function bodies and grants are intentionally unchanged in this migration.
ALTER FUNCTION public.set_updated_at() SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.user_has_permission(uuid, text, text, uuid) SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.is_admin_master() SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.is_admin_master(uuid) SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.pos_daily_closure_validate() SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.update_updated_at() SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.current_person_id() SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.can_manage_role_assignment() SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.can_manage_role_assignment(uuid) SET search_path = pg_catalog, public, auth, pg_temp;
ALTER FUNCTION public.tg_set_updated_at() SET search_path = pg_catalog, public, auth, pg_temp;
