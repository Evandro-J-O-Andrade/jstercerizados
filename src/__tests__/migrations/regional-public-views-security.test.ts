import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationPath = resolve(
  process.cwd(),
  'supabase/migrations/20261221110000_secure_regional_public_views.sql',
);
const migration = readFileSync(migrationPath, 'utf8');

describe('secure regional public views migration', () => {
  it('changes both regional views to invoker security', () => {
    expect(migration).toMatch(
      /ALTER VIEW public\.public_regional_municipalities_v1\s+SET\s+\(security_invoker = true\)/i,
    );
    expect(migration).toMatch(
      /ALTER VIEW public\.public_regional_coverage_v1\s+SET\s+\(security_invoker = true\)/i,
    );
  });

  it('adds a published J&S-only public policy for the source catalog', () => {
    expect(migration).toMatch(
      /CREATE POLICY regional_municipalities_public_read[\s\S]*TO anon, authenticated/i,
    );
    expect(migration).toMatch(/status = 'published'/i);
    expect(migration).toMatch(/published_at <= now\(\)/i);
    expect(migration).toMatch(/t\.slug = 'js-empregos'/i);
    expect(migration).toMatch(/t\.status = 'active'/i);
  });

  it('grants only projected source columns and never drops the table', () => {
    expect(migration).toMatch(
      /GRANT SELECT\s*\(\s*id,\s*tenant_id,\s*city,\s*uf,\s*slug,\s*is_headquarters,\s*display_order,\s*status,\s*published_at\s*\)\s*ON public\.regional_municipalities\s+TO anon/i,
    );
    expect(migration).not.toMatch(/DROP TABLE/i);
    expect(migration).not.toMatch(
      /GRANT SELECT ON public\.regional_municipalities TO anon/i,
    );
  });
});
