import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationPath = resolve(
  process.cwd(),
  'supabase/migrations/20261221120000_harden_internal_security_definer_execute.sql',
);
const migration = readFileSync(migrationPath, 'utf8');

describe('security definer execute hardening migration', () => {
  it('moves auth.uid-backed public policies to authenticated without changing predicates', () => {
    expect(migration).toMatch(/ALTER POLICY %I ON %I\.%I TO authenticated/i);
    expect(migration).toMatch(/roles = ARRAY\['public'\]::name\[\]/i);
    expect(migration).toMatch(/is_tenant_member/i);
    expect(migration).not.toMatch(/DROP POLICY/i);
  });

  it('removes public execution from internal helpers and preserves runtime roles', () => {
    expect(migration).toMatch(
      /REVOKE EXECUTE ON FUNCTION public\.is_tenant_member\(uuid\)\s+FROM PUBLIC, anon/i,
    );
    expect(migration).toMatch(
      /GRANT EXECUTE ON FUNCTION public\.is_tenant_member\(uuid\)\s+TO authenticated, service_role/i,
    );
    expect(migration).toMatch(
      /REVOKE EXECUTE ON FUNCTION public\.current_auth_person_id\(\)\s+FROM PUBLIC, anon/i,
    );
    expect(migration).toMatch(
      /REVOKE EXECUTE ON FUNCTION public\.guard_last_root_operation\(uuid, uuid, text\)\s+FROM PUBLIC, anon/i,
    );
    expect(migration).toMatch(
      /REVOKE ALL ON FUNCTION public\.service_areas_set_authorship\(\)\s+FROM PUBLIC, anon, authenticated/i,
    );
  });

  it('does not alter tables or function bodies', () => {
    expect(migration).not.toMatch(
      /DROP TABLE|ALTER TABLE|CREATE OR REPLACE FUNCTION/i,
    );
  });
});
