import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const state = {
    result: { data: null, error: null } as { data: unknown; error: unknown },
    calls: [] as Array<{ method: string; args: unknown[] }>,
    updates: [] as unknown[],
  };

  function makeBuilder() {
    const builder: Record<string, unknown> = {};
    const record =
      (method: string) =>
      (...args: unknown[]) => {
        state.calls.push({ method, args });
        return builder;
      };
    builder.select = record('select');
    builder.eq = record('eq');
    builder.is = record('is');
    builder.order = record('order');
    builder.update = (...args: unknown[]) => {
      state.calls.push({ method: 'update', args });
      state.updates.push(args[0]);
      return builder;
    };
    builder.single = async () => state.result;
    builder.maybeSingle = async () => state.result;
    builder.then = (
      resolve: (value: unknown) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => Promise.resolve(state.result).then(resolve, reject);
    return builder;
  }

  const client = { from: () => makeBuilder() };
  return { state, client };
});

vi.mock('@/lib/supabase', () => ({ getSupabaseClient: () => mocks.client }));

import { chatRepository } from './chat.repository';

const roomRow = {
  id: 'room-1',
  tenant_id: 'tenant-1',
  visitor_id: 'visitor-1',
  subject: 'Ajuda',
  status: 'active',
  area: 'suporte',
  assigned_to: 'op-1',
  created_at: '2026-12-11T10:00:00.000Z',
  updated_at: '2026-12-11T10:05:00.000Z',
};

describe('chatRepository — atribuição ao operador', () => {
  beforeEach(() => {
    mocks.state.calls.length = 0;
    mocks.state.updates.length = 0;
    mocks.state.result = { data: null, error: null };
  });

  it('assignOperator atribui somente sala waiting e sem operador, retornando a sala', async () => {
    mocks.state.result = { data: roomRow, error: null };

    const room = await chatRepository.assignOperator(
      'room-1',
      'op-1',
      'tenant-1',
    );

    expect(room).toMatchObject({
      id: 'room-1',
      status: 'active',
      assignedTo: 'op-1',
    });
    expect(mocks.state.updates[0]).toMatchObject({
      assigned_to: 'op-1',
      status: 'active',
    });
    expect(mocks.state.calls).toContainEqual({
      method: 'eq',
      args: ['status', 'waiting'],
    });
    expect(mocks.state.calls).toContainEqual({
      method: 'is',
      args: ['assigned_to', null],
    });
    expect(mocks.state.calls).toContainEqual({
      method: 'eq',
      args: ['tenant_id', 'tenant-1'],
    });
  });

  it('assignOperator trata PGRST116 (0 linhas) como sala indisponível, sem falso sucesso', async () => {
    mocks.state.result = {
      data: null,
      error: {
        code: 'PGRST116',
        message: 'JSON object requested, multiple (or no) rows returned',
      },
    };

    await expect(
      chatRepository.assignOperator('room-1', 'op-1', 'tenant-1'),
    ).rejects.toThrow(/já foi assumida/);
  });

  it('releaseRoom exige linha afetada em atendimento ativo', async () => {
    mocks.state.result = { data: [{ id: 'room-1' }], error: null };
    await expect(
      chatRepository.releaseRoom('room-1', 'tenant-1'),
    ).resolves.toBeUndefined();

    mocks.state.result = { data: [], error: null };
    await expect(
      chatRepository.releaseRoom('room-1', 'tenant-1'),
    ).rejects.toThrow(/não está mais em atendimento ativo/);
  });

  it('closeRoom exige linha afetada no tenant', async () => {
    mocks.state.result = { data: [{ id: 'room-1' }], error: null };
    await expect(
      chatRepository.closeRoom('room-1', 'tenant-1'),
    ).resolves.toBeUndefined();

    mocks.state.result = { data: [], error: null };
    await expect(
      chatRepository.closeRoom('room-1', 'tenant-1'),
    ).rejects.toThrow(/não encontrada neste tenant/);
  });
});
