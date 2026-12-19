
-- Internal auth trigger functions must not be callable as PostgREST RPCs.
REVOKE EXECUTE ON FUNCTION public.handle_auth_user_deleted() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_auth_user_updated() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

-- Keep tenant-aware authorization helpers authenticated-only.
REVOKE EXECUTE ON FUNCTION public.can_manage_role_assignment() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_manage_role_assignment(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_role_assignment() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_role_assignment(uuid) TO authenticated;
