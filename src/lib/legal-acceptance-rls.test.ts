import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  'supabase/migrations/20261216233927_legal_acceptances_self_insert.sql',
  'utf8',
);

describe('legal acceptance RLS contract', () => {
  it('adds a permissive self-only INSERT policy without disabling RLS', () => {
    expect(sql).toContain('legal_acceptances_self_insert');
    expect(sql).toContain('FOR INSERT TO authenticated');
    expect(sql).toContain('person_id = (SELECT public.current_person_id())');
    expect(sql).toContain(
      'actor_person_id IS NULL OR actor_person_id = person_id',
    );
    expect(sql).toContain('public.is_tenant_member(tenant_id)');
    expect(sql).toContain("t.status = 'active'");
    expect(sql).not.toMatch(/DISABLE\s+ROW\s+LEVEL\s+SECURITY/i);
    expect(sql).not.toContain('service_role');
  });
});
