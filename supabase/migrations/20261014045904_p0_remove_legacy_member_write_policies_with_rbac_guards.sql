
DO $$
DECLARE p record;
BEGIN
  FOR p IN
    SELECT legacy.tablename, legacy.policyname
    FROM pg_policies legacy
    WHERE legacy.schemaname='public'
      AND legacy.roles::text LIKE '%public%'
      AND legacy.cmd IN ('INSERT','UPDATE','DELETE')
      AND (
        legacy.policyname LIKE '%\_member\_write' ESCAPE '\'
        OR legacy.policyname LIKE '%\_member\_update' ESCAPE '\'
        OR legacy.policyname LIKE '%\_member\_delete' ESCAPE '\'
      )
      AND (
        COALESCE(legacy.qual,'') ILIKE '%is_tenant_member%'
        OR COALESCE(legacy.with_check,'') ILIKE '%is_tenant_member%'
      )
      AND EXISTS (
        SELECT 1 FROM pg_policies canonical
        WHERE canonical.schemaname='public'
          AND canonical.tablename=legacy.tablename
          AND canonical.cmd=legacy.cmd
          AND canonical.roles::text LIKE '%authenticated%'
          AND (canonical.policyname LIKE '%rbac%' OR canonical.policyname LIKE '%finance%')
      )
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I',p.policyname,'public',p.tablename);
  END LOOP;
END $$;