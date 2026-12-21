import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationPath = resolve(
  process.cwd(),
  'supabase/migrations/20261221150100_restrict_candidate_storage_helper.sql',
);
const migration = readFileSync(migrationPath, 'utf8');

describe('candidate document helper ACL migration', () => {
  it('revokes implicit and non-runtime execution and grants authenticated only', () => {
    expect(migration).toMatch(
      /REVOKE ALL ON FUNCTION public\.candidate_document_storage_permission\(text, text\)\s+FROM PUBLIC, anon, authenticated, service_role/i,
    );
    expect(migration).toMatch(
      /GRANT EXECUTE ON FUNCTION public\.candidate_document_storage_permission\(text, text\)\s+TO authenticated/i,
    );
  });
});
