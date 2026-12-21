import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationPath = resolve(
  process.cwd(),
  'supabase/migrations/20261221150000_reconcile_candidate_document_permissions.sql',
);
const migration = readFileSync(migrationPath, 'utf8');

describe('candidate document permission alias migration', () => {
  it('keeps the helper invoker-safe and recognizes both existing permission namespaces', () => {
    expect(migration).toMatch(/candidate_document_storage_permission/i);
    expect(migration).toMatch(/SECURITY INVOKER/i);
    expect(migration).toMatch(/'candidate_documents'/i);
    expect(migration).toMatch(/'candidates\.documents'/i);
    expect(migration).toMatch(/candidate_documents\.read/i);
    expect(migration).toMatch(/candidates\.documents\.read/i);
  });

  it('recreates only private-document policies and preserves owner checks', () => {
    expect(
      migration.match(/DROP POLICY IF EXISTS private_documents_/g)?.length,
    ).toBe(4);
    expect(migration).toMatch(/storage\.foldername\(name\)/i);
    expect(migration).toMatch(/auth\.uid\(\)/i);
    expect(migration).not.toMatch(/TO anon/i);
  });
});
