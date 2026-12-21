import { describe, expect, it, vi } from 'vitest';
import { createPrivateConnectInboxChannel } from './realtime';

describe('Connect Realtime', () => {
  it('assina alterações de salas e participantes no canal privado do Inbox', () => {
    const onChange = vi.fn();
    const channel = {
      on: vi.fn(),
    };
    channel.on.mockReturnValue(channel);
    const supabase = {
      channel: vi.fn(() => channel),
    };

    const result = createPrivateConnectInboxChannel(
      supabase as never,
      onChange,
    );

    expect(result).toBe(channel);
    expect(supabase.channel).toHaveBeenCalledWith('jse-connect-inbox', {
      config: { private: true },
    });
    expect(channel.on).toHaveBeenNthCalledWith(
      1,
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chat_rooms' },
      onChange,
    );
    expect(channel.on).toHaveBeenNthCalledWith(
      2,
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chat_participants' },
      onChange,
    );
  });
});
