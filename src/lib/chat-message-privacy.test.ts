import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  'supabase/migrations/20261216000006_chat_message_participant_only.sql',
  'utf8',
);

describe('chat message privacy boundary', () => {
  it('does not turn queue visibility into message visibility', () => {
    expect(sql).toContain(
      'DROP POLICY IF EXISTS chat_messages_participant_or_support_read',
    );
    expect(sql).toContain('chat_messages_participant_read');
    expect(sql).toContain('USING (public.chat_is_participant(room_id))');
    expect(sql).not.toContain('queue.read');
  });
});
