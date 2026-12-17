import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  'supabase/proposals/20261216000008_oauth_bootstrap_context_guard.sql',
  'utf8',
);

describe('OAuth bootstrap context guard', () => {
  it('does not bootstrap candidate or company for NULL/unknown context', () => {
    expect(sql).toContain(
      "COALESCE(NEW.raw_user_meta_data ->> 'signup_context', '') <> 'candidato'",
    );
    expect(sql).toContain(
      "COALESCE(NEW.raw_user_meta_data ->> 'signup_context', '') <> 'empresa'",
    );
  });

  it('keeps candidate bootstrap idempotent and never grants privileged roles', () => {
    expect(sql).toContain('ON CONFLICT (person_id, tenant_id) DO NOTHING');
    expect(sql).toContain("WHERE name = 'candidato'");
    expect(sql).not.toContain('admin_master');
  });
});
