import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  'supabase/migrations/20261216000004_support_chat_role_permissions.sql',
  'utf8',
);

describe('support chat role permission contract', () => {
  it('grants only the queue capabilities to existing support roles', () => {
    expect(sql).toContain("r.name IN ('support', 'support_agent')");
    expect(sql).toContain(
      "p.code IN ('support_chat.queue.read', 'support_chat.assign')",
    );
    expect(sql).toContain('ON CONFLICT (role_id, permission_id) DO NOTHING');
    expect(sql).not.toContain('admin_master');
    expect(sql).not.toContain('tenant_admin');
  });
});
