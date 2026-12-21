-- F2c follow-up: least-privilege ACL for the invoker-safe storage helper.

BEGIN;

REVOKE ALL ON FUNCTION public.candidate_document_storage_permission(text, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.candidate_document_storage_permission(text, text)
  TO authenticated;

COMMIT;
