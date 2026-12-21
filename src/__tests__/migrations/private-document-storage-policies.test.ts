import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationPath = resolve(
  process.cwd(),
  'supabase/migrations/20261221130000_private_document_storage_policies.sql',
);
const migration = readFileSync(migrationPath, 'utf8');

describe('private document storage policy migration', () => {
  it('creates authenticated-only policies for the private bucket', () => {
    expect(migration).toMatch(/private_documents_read[\s\S]*TO authenticated/i);
    expect(migration).toMatch(
      /private_documents_insert[\s\S]*TO authenticated/i,
    );
    expect(migration).toMatch(
      /private_documents_update[\s\S]*TO authenticated/i,
    );
    expect(migration).toMatch(
      /private_documents_delete[\s\S]*TO authenticated/i,
    );
    expect(migration).not.toMatch(/TO anon/i);
  });

  it('requires the tenant/person path and owner or candidate-document permission', () => {
    expect(migration).toMatch(/bucket_id = 'private-documents'/i);
    expect(migration).toMatch(/storage\.foldername\(name\)/i);
    expect(migration).toMatch(/auth\.uid\(\)/i);
    expect(migration).toMatch(/user_has_permission\(auth\.uid\(\)/i);
    expect(migration).toMatch(/candidate_documents.*read/i);
    expect(migration).toMatch(/candidate_documents.*update/i);
  });

  it('is idempotent and does not expose a public read policy', () => {
    expect(migration.match(/DROP POLICY IF EXISTS/g)?.length).toBe(4);
    expect(migration).not.toMatch(/FOR SELECT TO public/i);
    expect(migration).not.toMatch(
      /bucket_id = 'private-documents'[\s\S]*TO anon/i,
    );
  });
});
