
-- P0 security remediation: application-facing roles must never be able to TRUNCATE.
-- Preserve service_role/backend privileges; RLS does not govern TRUNCATE.
REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon, authenticated, PUBLIC;

-- Prevent the same exposure from being reintroduced by future tables created
-- under the migration execution role.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE TRUNCATE ON TABLES FROM anon, authenticated, PUBLIC;
