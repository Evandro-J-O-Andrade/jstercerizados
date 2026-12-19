
-- Public clients may read explicitly public/RLS-approved records and use
-- dedicated validated RPCs, but may not directly mutate arbitrary public tables.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, MAINTAIN, REFERENCES, TRIGGER
  ON ALL TABLES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE INSERT, UPDATE, DELETE, TRUNCATE, MAINTAIN, REFERENCES, TRIGGER
  ON TABLES FROM anon;
