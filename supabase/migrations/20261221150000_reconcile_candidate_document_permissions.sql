-- F2c: reconcile the two existing permission namespaces without widening access.
-- candidate_documents.read/update/delete and candidates.documents.read/manage
-- are both real catalog contracts; the helper accepts only the matching action.

BEGIN;

CREATE OR REPLACE FUNCTION public.candidate_document_storage_permission(
  p_tenant text,
  p_action text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT CASE
    WHEN p_tenant ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      AND p_action IN ('read', 'update', 'delete')
    THEN public.user_has_permission(auth.uid(), 'candidate_documents', p_action, p_tenant::uuid)
      OR public.user_has_permission(auth.uid(), 'candidates.documents', p_action, p_tenant::uuid)
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.candidate_document_storage_permission(text, text)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.candidate_document_storage_permission(text, text)
  TO authenticated;

DROP POLICY IF EXISTS private_documents_read ON storage.objects;
DROP POLICY IF EXISTS private_documents_insert ON storage.objects;
DROP POLICY IF EXISTS private_documents_update ON storage.objects;
DROP POLICY IF EXISTS private_documents_delete ON storage.objects;

CREATE POLICY private_documents_read
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'private-documents'
    AND (storage.foldername(name))[1] = 'tenant'
    AND (storage.foldername(name))[3] = 'person'
    AND (storage.foldername(name))[5] = 'curriculos'
    AND (
      EXISTS (
        SELECT 1 FROM public.people p
        JOIN public.tenant_memberships tm ON tm.person_id = p.id
        WHERE p.auth_user_id = auth.uid()
          AND p.id::text = (storage.foldername(name))[4]
          AND tm.tenant_id::text = (storage.foldername(name))[2]
          AND tm.status = 'active'
      )
      OR public.candidate_document_storage_permission((storage.foldername(name))[2], 'read')
    )
  );

CREATE POLICY private_documents_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'private-documents'
    AND (storage.foldername(name))[1] = 'tenant'
    AND (storage.foldername(name))[3] = 'person'
    AND (storage.foldername(name))[5] = 'curriculos'
    AND EXISTS (
      SELECT 1 FROM public.people p
      JOIN public.tenant_memberships tm ON tm.person_id = p.id
      WHERE p.auth_user_id = auth.uid()
        AND p.id::text = (storage.foldername(name))[4]
        AND tm.tenant_id::text = (storage.foldername(name))[2]
        AND tm.status = 'active'
    )
  );

CREATE POLICY private_documents_update
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'private-documents'
    AND (
      EXISTS (
        SELECT 1 FROM public.people p
        JOIN public.tenant_memberships tm ON tm.person_id = p.id
        WHERE p.auth_user_id = auth.uid()
          AND p.id::text = (storage.foldername(name))[4]
          AND tm.tenant_id::text = (storage.foldername(name))[2]
          AND tm.status = 'active'
      )
      OR public.candidate_document_storage_permission((storage.foldername(name))[2], 'update')
    )
  )
  WITH CHECK (bucket_id = 'private-documents');

CREATE POLICY private_documents_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'private-documents'
    AND (
      EXISTS (
        SELECT 1 FROM public.people p
        JOIN public.tenant_memberships tm ON tm.person_id = p.id
        WHERE p.auth_user_id = auth.uid()
          AND p.id::text = (storage.foldername(name))[4]
          AND tm.tenant_id::text = (storage.foldername(name))[2]
          AND tm.status = 'active'
      )
      OR public.candidate_document_storage_permission((storage.foldername(name))[2], 'delete')
    )
  );

COMMIT;
