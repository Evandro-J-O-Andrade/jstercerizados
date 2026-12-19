
-- Application-facing roles do not need table maintenance, trigger creation,
-- foreign-key creation, or truncate privileges. Preserve ordinary DML grants
-- because existing modules depend on table-specific grants plus RLS.
REVOKE MAINTAIN, REFERENCES, TRIGGER, TRUNCATE
  ON ALL TABLES IN SCHEMA public FROM anon, authenticated, PUBLIC;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON TABLES FROM anon, authenticated, PUBLIC;
