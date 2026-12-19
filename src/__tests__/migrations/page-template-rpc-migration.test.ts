import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationPath = resolve(
  process.cwd(),
  'supabase/migrations/20261219000100_resolve_page_template_live_tenant_schema.sql',
);
const migration = readFileSync(migrationPath, 'utf8');

describe('resolve_page_template schema repair migration', () => {
  it('keeps the RPC schema-compatible without inventing tenant/person fields', () => {
    expect(migration).toMatch(
      /CREATE OR REPLACE FUNCTION public\.resolve_page_template\(\s*p_key text,\s*p_person_id uuid DEFAULT NULL,\s*p_tenant_id uuid DEFAULT NULL\s*\)/i,
    );
    expect(migration).toMatch(/'name', coalesce\(tenant_row\.name, ''\)/i);
    expect(migration).toMatch(/'slug', coalesce\(tenant_row\.slug, ''\)/i);
    expect(migration).not.toMatch(/\b(?:tenant_row|t)\.plan\b/i);
    expect(migration).not.toMatch(/\bperson_row\.(?:phone|document)\b/i);
    expect(migration).not.toMatch(/\b(?:CREATE|ALTER)\s+TABLE\b/i);
  });

  it('retains invoker security and rejects unauthorized caller-supplied context', () => {
    expect(migration).toMatch(/SECURITY INVOKER/i);
    expect(migration).toMatch(
      /p_person_id IS DISTINCT FROM public\.current_person_id\(\)/i,
    );
    expect(migration).toMatch(/public\.is_admin_master\(\)/i);
    expect(migration).toMatch(/public\.is_tenant_member\(p_tenant_id\)/i);
    expect(migration).toMatch(/ERRCODE = '42501'/i);
  });

  it('removes implicit PUBLIC execution while preserving explicit runtime roles', () => {
    expect(migration).toMatch(
      /REVOKE ALL ON FUNCTION public\.resolve_page_template\(text, uuid, uuid\) FROM PUBLIC/i,
    );
    expect(migration).toMatch(
      /GRANT EXECUTE ON FUNCTION public\.resolve_page_template\(text, uuid, uuid\)\s+TO anon, authenticated, service_role/i,
    );
  });
});
