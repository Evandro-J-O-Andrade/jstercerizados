import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  'supabase/migrations/20261216000002_chat_participant_rls.sql',
  'utf8',
);

describe('chat participant RLS migration contract', () => {
  it('removes the known tenant-wide policies before adding participant policies', () => {
    expect(sql).toContain('DROP POLICY IF EXISTS chat_messages_member_read');
    expect(sql).toContain(
      'DROP POLICY IF EXISTS chat_participants_member_read',
    );
    expect(sql).toContain('DROP POLICY IF EXISTS chat_rooms_member_read');
    expect(sql).toContain('chat_messages_participant_or_support_read');
    expect(sql).toContain('chat_is_participant(room_id)');
  });

  it('does not allow browser self-enrollment or forged handoffs', () => {
    expect(sql).toContain('chat_participants_no_direct_insert');
    expect(sql).toContain('chat_handoffs_no_direct_insert');
    expect(sql).toContain('WITH CHECK (false)');
    expect(sql).toContain('claim_chat_room');
  });

  it('keeps anonymous table access revoked and publishes only chat tables', () => {
    expect(sql).toContain(
      'REVOKE ALL ON public.chat_rooms, public.chat_participants, public.chat_messages, public.chat_handoffs FROM anon',
    );
    expect(sql).toContain(
      'ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages',
    );
  });
});
