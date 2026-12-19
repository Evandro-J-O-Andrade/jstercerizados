
-- Storage object metadata must never be truncatable or structurally alterable by clients.
REVOKE TRUNCATE, MAINTAIN, REFERENCES, TRIGGER
  ON ALL TABLES IN SCHEMA storage FROM anon, authenticated, PUBLIC;
