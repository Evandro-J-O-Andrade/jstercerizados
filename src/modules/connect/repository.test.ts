import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: vi.fn(),
}));

import { getSupabaseClient } from '@/lib/supabase';
import { connectRepository } from './repository';

function query(data: unknown, error: unknown = null) {
  const chain = {
    select: vi.fn(),
    eq: vi.fn(),
    in: vi.fn(),
    order: vi.fn(),
    insert: vi.fn(),
    single: vi.fn(),
    then: vi.fn((resolve: (value: unknown) => unknown) =>
      Promise.resolve({ data, error }).then(resolve),
    ),
  };
  for (const method of ['select', 'eq', 'in', 'order', 'insert']) {
    chain[method as keyof typeof chain].mockReturnValue(chain);
  }
  chain.single.mockResolvedValue({ data, error });
  return chain;
}

afterEach(() => vi.clearAllMocks());

describe('connectRepository', () => {
  it('lista somente salas presentes na participação da pessoa autenticada', async () => {
    const participants = query([{ room_id: 'room-1' }]);
    const rooms = query([
      {
        id: 'room-1',
        tenant_id: 'tenant-1',
        created_by_person_id: 'person-1',
        title: 'Inbox',
        type: 'direct',
        status: 'open',
        created_at: 'now',
        updated_at: 'now',
      },
    ]);
    const supabase = {
      auth: {
        getUser: vi
          .fn()
          .mockResolvedValue({ data: { user: { id: 'auth-1' } }, error: null }),
      },
      from: vi.fn((table: string) => {
        if (table === 'people') return query({ id: 'person-1' });
        if (table === 'chat_participants') return participants;
        return rooms;
      }),
    };
    vi.mocked(getSupabaseClient).mockReturnValue(supabase as never);

    await expect(connectRepository.listMyRooms()).resolves.toEqual([
      expect.objectContaining({ id: 'room-1', tenantId: 'tenant-1' }),
    ]);
    expect(supabase.from).toHaveBeenCalledWith('chat_participants');
  });

  it('marks Inbox replies as agent messages and ignores client-supplied sender type', async () => {
    const message = query({
      id: 'message-1',
      room_id: 'room-1',
      sender_person_id: 'person-1',
      sender_type: 'agent',
      content: 'Olá',
      metadata: {},
      created_at: 'now',
    });
    const supabase = {
      auth: {
        getUser: vi
          .fn()
          .mockResolvedValue({ data: { user: { id: 'auth-1' } }, error: null }),
      },
      from: vi.fn((table: string) =>
        table === 'people' ? query({ id: 'person-1' }) : message,
      ),
    };
    vi.mocked(getSupabaseClient).mockReturnValue(supabase as never);

    const input = Object.assign(
      { roomId: 'room-1', content: 'Olá' },
      { senderType: 'user' },
    );
    await expect(connectRepository.sendMessage(input)).resolves.toMatchObject({
      senderPersonId: 'person-1',
      senderType: 'agent',
    });
    expect(message.insert).toHaveBeenCalledWith({
      room_id: 'room-1',
      sender_person_id: 'person-1',
      sender_type: 'agent',
      content: 'Olá',
      metadata: {},
    });
  });
});
