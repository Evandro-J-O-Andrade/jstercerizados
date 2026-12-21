-- F2 uploads: owner/tenant-scoped policies for private candidate documents.
-- Expected path: tenant/<tenant_id>/person/<person_id>/curriculos/<file>.

BEGIN;

DROP POLICY IF EXISTS private_documents_read ON storage.objects;
DROP POLICY IF EXISTS private_documents_insert ON storage.objects;
DROP POLICY IF EXISTS private_documents_update ON storage.objects;
DROP POLICY IF EXISTS private_documents_delete ON storage.objects;

CREATE POLICY private_documents_read
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'private-documents'
    AND (storage.foldername(name))[1] = 'tenant'
    AND (storage.foldername(name))[3] = 'person'
    AND (storage.foldername(name))[5] = 'curriculos'
    AND (
      EXISTS (
        SELECT 1
        FROM public.people p
        JOIN public.tenant_memberships tm ON tm.person_id = p.id
        WHERE p.auth_user_id = auth.uid()
          AND p.id::text = (storage.foldername(name))[4]
          AND tm.tenant_id::text = (storage.foldername(name))[2]
          AND tm.status = 'active'
      )
      OR CASE
        WHEN (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
          THEN public.user_has_permission(auth.uid(), 'candidate_documents', 'read', ((storage.foldername(name))[2])::uuid)
        ELSE false
      END
    )
  );

CREATE POLICY private_documents_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'private-documents'
    AND (storage.foldername(name))[1] = 'tenant'
    AND (storage.foldername(name))[3] = 'person'
    AND (storage.foldername(name))[5] = 'curriculos'
    AND EXISTS (
      SELECT 1
      FROM public.people p
      JOIN public.tenant_memberships tm ON tm.person_id = p.id
      WHERE p.auth_user_id = auth.uid()
        AND p.id::text = (storage.foldername(name))[4]
        AND tm.tenant_id::text = (storage.foldername(name))[2]
        AND tm.status = 'active'
    )
  );

CREATE POLICY private_documents_update
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'private-documents'
    AND (
      EXISTS (
        SELECT 1
        FROM public.people p
        JOIN public.tenant_memberships tm ON tm.person_id = p.id
        WHERE p.auth_user_id = auth.uid()
          AND p.id::text = (storage.foldername(name))[4]
          AND tm.tenant_id::text = (storage.foldername(name))[2]
          AND tm.status = 'active'
      )
      OR CASE
        WHEN (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
          THEN public.user_has_permission(auth.uid(), 'candidate_documents', 'update', ((storage.foldername(name))[2])::uuid)
        ELSE false
      END
    )
  )
  WITH CHECK (bucket_id = 'private-documents');

CREATE POLICY private_documents_delete
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'private-documents'
    AND (
      EXISTS (
        SELECT 1
        FROM public.people p
        JOIN public.tenant_memberships tm ON tm.person_id = p.id
        WHERE p.auth_user_id = auth.uid()
          AND p.id::text = (storage.foldername(name))[4]
          AND tm.tenant_id::text = (storage.foldername(name))[2]
          AND tm.status = 'active'
      )
      OR CASE
        WHEN (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
          THEN public.user_has_permission(auth.uid(), 'candidate_documents', 'delete', ((storage.foldername(name))[2])::uuid)
        ELSE false
      END
    )
  );

COMMIT;
