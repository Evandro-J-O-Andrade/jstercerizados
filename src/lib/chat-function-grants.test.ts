import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  'supabase/migrations/20261216000005_revoke_chat_function_anon.sql',
  'utf8',
);

describe('chat SECURITY DEFINER function grants', () => {
  it('revokes anonymous execution from every chat helper', () => {
    expect(sql).toContain(
      'REVOKE ALL ON FUNCTION public.claim_chat_room(uuid) FROM anon',
    );
    expect(sql).toContain(
      'REVOKE ALL ON FUNCTION public.chat_current_person_id() FROM anon',
    );
    expect(sql).toContain(
      'REVOKE ALL ON FUNCTION public.chat_is_participant(uuid) FROM anon',
    );
    expect(sql).toContain(
      'REVOKE ALL ON FUNCTION public.chat_is_support_operator(uuid, text) FROM anon',
    );
  });
});
