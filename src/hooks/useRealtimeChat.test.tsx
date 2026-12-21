import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

const mocks = vi.hoisted(() => {
  const rooms: Record<string, Record<string, unknown>> = {
    'room-1': {
      id: 'room-1',
      tenant_id: 'tenant-1',
      visitor_id: 'visitor-1',
      subject: 'Ajuda',
      status: 'active',
      assigned_to: 'op-1',
      created_at: '2026-12-11T10:00:00.000Z',
      updated_at: '2026-12-11T10:05:00.000Z',
    },
    'room-2': {
      id: 'room-2',
      tenant_id: 'tenant-1',
      visitor_id: 'visitor-2',
      subject: 'Outra conversa',
      status: 'active',
      assigned_to: 'op-1',
      created_at: '2026-12-11T11:00:00.000Z',
      updated_at: '2026-12-11T11:05:00.000Z',
    },
  };

  const messagesByRoom: Record<string, Record<string, unknown>[]> = {
    'room-1': [
      {
        id: 'msg-1',
        tenant_id: 'tenant-1',
        room_id: 'room-1',
        role: 'user',
        content: 'Preciso de ajuda',
        created_at: '2026-12-11T10:01:00.000Z',
      },
    ],
    'room-2': [],
  };

  const inserted: Record<string, unknown>[] = [];

  function makeBuilder(table: string) {
    const filters: Record<string, unknown> = {};
    const builder: Record<string, unknown> = {};
    builder.select = () => builder;
    builder.eq = (column: string, value: unknown) => {
      filters[column] = value;
      return builder;
    };
    builder.is = () => builder;
    builder.order = () => builder;
    builder.single = async () =>
      table === 'chat_rooms'
        ? { data: rooms[String(filters.id)] ?? null, error: null }
        : { data: null, error: null };
    builder.maybeSingle = async () => ({
      data: rooms[String(filters.id)] ?? null,
      error: null,
    });
    builder.insert = async (payload: Record<string, unknown>) => {
      inserted.push(payload);
      return { error: null };
    };
    builder.then = (
      resolve: (value: unknown) => unknown,
      reject?: (reason: unknown) => unknown,
    ) =>
      Promise.resolve({
        data:
          table === 'chat_messages'
            ? (messagesByRoom[String(filters.room_id)] ?? [])
            : [],
        error: null,
      }).then(resolve, reject);
    return builder;
  }

  const channel: Record<string, unknown> = {};
  channel.on = () => channel;
  channel.subscribe = () => channel;

  const client = {
    from: (table: string) => makeBuilder(table),
    channel: () => channel,
    removeChannel: vi.fn(),
  };

  return { client, inserted, messagesByRoom };
});

vi.mock('@/lib/supabase', () => ({ getSupabaseClient: () => mocks.client }));

import { useRealtimeChat } from './useRealtimeChat';

describe('useRealtimeChat — autoria e isolamento entre salas', () => {
  beforeEach(() => {
    mocks.inserted.length = 0;
  });

  it('mapeia mensagens do banco (snake_case) para o contrato camelCase', async () => {
    const { result } = renderHook(() => useRealtimeChat('room-1', 'agent'));

    await waitFor(() => expect(result.current.messages).toHaveLength(1));

    const [message] = result.current.messages;
    expect(message).toMatchObject({
      id: 'msg-1',
      roomId: 'room-1',
      role: 'user',
      createdAt: '2026-12-11T10:01:00.000Z',
    });
    expect(message).not.toHaveProperty('created_at');
    expect(message).not.toHaveProperty('room_id');
  });

  it('operador envia com role agent e tenant_id derivado da sala', async () => {
    const { result } = renderHook(() => useRealtimeChat('room-1', 'agent'));
    await waitFor(() => expect(result.current.room?.id).toBe('room-1'));

    let sent = false;
    await act(async () => {
      sent = await result.current.sendMessage('Claro, posso ajudar.');
    });

    expect(sent).toBe(true);
    expect(mocks.inserted).toEqual([
      {
        room_id: 'room-1',
        tenant_id: 'tenant-1',
        role: 'agent',
        content: 'Claro, posso ajudar.',
      },
    ]);
  });

  it('visitante mantém role user por padrão', async () => {
    const { result } = renderHook(() => useRealtimeChat('room-1'));
    await waitFor(() => expect(result.current.room?.id).toBe('room-1'));

    await act(async () => {
      await result.current.sendMessage('Ainda preciso de ajuda.');
    });

    expect(mocks.inserted[0]).toMatchObject({
      room_id: 'room-1',
      role: 'user',
    });
  });

  it('trocar de sala não vaza histórico da sala anterior', async () => {
    const { result, rerender } = renderHook(
      ({ roomId }: { roomId: string }) => useRealtimeChat(roomId, 'agent'),
      { initialProps: { roomId: 'room-1' } },
    );
    await waitFor(() => expect(result.current.messages).toHaveLength(1));

    rerender({ roomId: 'room-2' });

    await waitFor(() => expect(result.current.room?.id).toBe('room-2'));
    expect(result.current.messages).toHaveLength(0);
  });
});
