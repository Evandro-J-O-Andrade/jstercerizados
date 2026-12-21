import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  isJseConnectEnabled: vi.fn(),
  listMyRooms: vi.fn(),
  listSupportQueue: vi.fn(),
  claimRoom: vi.fn(),
  listParticipants: vi.fn(),
  listMessages: vi.fn(),
  sendMessage: vi.fn(),
  createInboxChannel: vi.fn(),
  createChannel: vi.fn(),
  getSupabaseClient: vi.fn(),
}));

vi.mock('@/modules/connect', () => ({
  isJseConnectEnabled: mocks.isJseConnectEnabled,
  connectRepository: {
    listMyRooms: mocks.listMyRooms,
    listSupportQueue: mocks.listSupportQueue,
    claimRoom: mocks.claimRoom,
    listParticipants: mocks.listParticipants,
    listMessages: mocks.listMessages,
    sendMessage: mocks.sendMessage,
  },
  createPrivateConnectInboxChannel: mocks.createInboxChannel,
  createPrivateConnectRoomChannel: mocks.createChannel,
}));
vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: mocks.getSupabaseClient,
}));

import { ConnectInboxPage } from './ConnectInboxPage';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function room(id: string, title: string) {
  return {
    id,
    tenantId: 'tenant-1',
    createdByPersonId: 'person-1',
    title,
    type: 'human',
    status: 'open',
    createdAt: '2026-12-16T12:00:00Z',
    updatedAt: '2026-12-16T12:00:00Z',
  };
}

function message(id: string, roomId: string, content: string) {
  return {
    id,
    roomId,
    senderPersonId: 'person-1',
    senderType: 'agent' as const,
    content,
    metadata: {},
    createdAt: '2026-12-16T12:00:00Z',
  };
}

describe('ConnectInboxPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSupabaseClient.mockReturnValue(null);
    mocks.createInboxChannel.mockReturnValue(null);
    mocks.createChannel.mockReturnValue(null);
    mocks.listMyRooms.mockResolvedValue([
      {
        id: 'room-1',
        tenantId: 'tenant-1',
        createdByPersonId: 'person-1',
        title: 'Atendimento J&S',
        type: 'direct',
        status: 'open',
        createdAt: '2026-12-16T12:00:00Z',
        updatedAt: '2026-12-16T12:00:00Z',
      },
    ]);
    mocks.listSupportQueue.mockResolvedValue([]);
    mocks.claimRoom.mockResolvedValue(undefined);
    mocks.listParticipants.mockResolvedValue([
      {
        id: 'participant-1',
        roomId: 'room-1',
        personId: 'person-1',
        displayName: 'Pessoa autorizada',
        createdAt: '2026-12-16T12:00:00Z',
      },
    ]);
    mocks.listMessages.mockResolvedValue([
      {
        id: 'message-1',
        roomId: 'room-1',
        senderPersonId: 'person-1',
        senderType: 'agent',
        content: 'Olá',
        metadata: {},
        createdAt: '2026-12-16T12:00:00Z',
      },
    ]);
    mocks.sendMessage.mockResolvedValue({
      id: 'message-2',
      roomId: 'room-1',
      senderPersonId: 'person-1',
      senderType: 'agent',
      content: 'Resposta',
      metadata: {},
      createdAt: '2026-12-16T12:01:00Z',
    });
  });

  it('mantém o Inbox desabilitado sem consultar dados', () => {
    mocks.isJseConnectEnabled.mockReturnValue(false);
    render(<ConnectInboxPage />);
    expect(
      screen.getByRole('heading', { name: 'J&S Connect indisponível' }),
    ).toBeInTheDocument();
    expect(mocks.listMyRooms).not.toHaveBeenCalled();
  });

  it('carrega somente conversas do repository e envia mensagem persistida', async () => {
    mocks.isJseConnectEnabled.mockReturnValue(true);
    render(<ConnectInboxPage />);

    fireEvent.click(
      await screen.findByRole('button', { name: /Atendimento J&S/ }),
    );
    expect(await screen.findByText('Olá')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Mensagem'), {
      target: { value: 'Resposta' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));

    await waitFor(() =>
      expect(mocks.sendMessage).toHaveBeenCalledWith({
        roomId: 'room-1',
        content: 'Resposta',
      }),
    );
    expect(await screen.findByText('Resposta')).toBeInTheDocument();
  });

  it('atualiza a fila pelo repository sem recarregar a aplicação inteira', async () => {
    mocks.isJseConnectEnabled.mockReturnValue(true);
    render(<ConnectInboxPage />);

    await screen.findByRole('button', { name: /Atendimento J&S/ });
    expect(mocks.listMyRooms).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));

    await waitFor(() => expect(mocks.listMyRooms).toHaveBeenCalledTimes(2));
    expect(mocks.listSupportQueue).toHaveBeenCalledTimes(2);
  });

  it('clears the prior room, ignores stale loads, dedupes realtime messages, and reports refresh failures', async () => {
    mocks.isJseConnectEnabled.mockReturnValue(true);
    mocks.listMyRooms.mockResolvedValue([
      room('room-1', 'Sala Um'),
      room('room-2', 'Sala Dois'),
    ]);
    const firstLoad = deferred<ReturnType<typeof message>[]>();
    const staleRefresh = deferred<ReturnType<typeof message>[]>();
    const secondLoad = deferred<ReturnType<typeof message>[]>();
    const secondRefresh = deferred<ReturnType<typeof message>[]>();
    let firstCalls = 0;
    let secondCalls = 0;
    const refreshByRoom = new Map<string, () => void>();
    mocks.listMessages.mockImplementation((roomId: string) => {
      if (roomId === 'room-1') {
        return firstCalls++ === 0 ? firstLoad.promise : staleRefresh.promise;
      }
      return secondCalls++ === 0 ? secondLoad.promise : secondRefresh.promise;
    });
    mocks.getSupabaseClient.mockReturnValue({
      removeChannel: vi.fn(),
    } as never);
    mocks.createChannel.mockImplementation(
      (_client: unknown, roomId: string, onRefresh: () => void) => {
        refreshByRoom.set(roomId, onRefresh);
        return { subscribe: () => ({ roomId }) };
      },
    );
    mocks.createInboxChannel.mockReturnValue({ subscribe: () => ({}) });

    render(<ConnectInboxPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Sala Um/ }));
    await waitFor(() =>
      expect(mocks.listMessages).toHaveBeenCalledWith('room-1'),
    );
    await act(async () => {
      firstLoad.resolve([message('old-1', 'room-1', 'Histórico antigo')]);
      await firstLoad.promise;
    });
    expect(await screen.findByText('Histórico antigo')).toBeInTheDocument();

    act(() => refreshByRoom.get('room-1')?.());
    await waitFor(() => expect(mocks.listMessages).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button', { name: /Sala Dois/ }));
    expect(screen.queryByText('Histórico antigo')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(mocks.listMessages).toHaveBeenCalledWith('room-2'),
    );

    await act(async () => {
      secondLoad.resolve([message('new-1', 'room-2', 'Histórico novo')]);
      await secondLoad.promise;
    });
    expect(await screen.findByText('Histórico novo')).toBeInTheDocument();

    await act(async () => {
      staleRefresh.resolve([
        message('old-late', 'room-1', 'Resposta antiga tardia'),
      ]);
      await staleRefresh.promise;
    });
    expect(
      screen.queryByText('Resposta antiga tardia'),
    ).not.toBeInTheDocument();

    act(() => refreshByRoom.get('room-2')?.());
    await waitFor(() => expect(mocks.listMessages).toHaveBeenCalledTimes(4));
    await act(async () => {
      secondRefresh.resolve([
        message('new-1', 'room-2', 'Histórico novo'),
        message('new-1', 'room-2', 'Histórico novo'),
        message('new-2', 'room-2', 'Mensagem realtime'),
      ]);
      await secondRefresh.promise;
    });
    expect(screen.getAllByText('Histórico novo')).toHaveLength(1);
    expect(screen.getAllByText('Mensagem realtime')).toHaveLength(1);

    mocks.listMessages.mockRejectedValueOnce(
      new Error('realtime refresh failed'),
    );
    act(() => refreshByRoom.get('room-2')?.());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'realtime refresh failed',
    );
  });

  it('preserves a new A draft when an earlier A send completes after an A-B-A switch', async () => {
    mocks.isJseConnectEnabled.mockReturnValue(true);
    mocks.listMyRooms.mockResolvedValue([
      room('room-1', 'Sala Um'),
      room('room-2', 'Sala Dois'),
    ]);
    mocks.listMessages.mockResolvedValue([]);
    const pendingSend = deferred<ReturnType<typeof message>>();
    mocks.sendMessage.mockReturnValue(pendingSend.promise);

    render(<ConnectInboxPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Sala Um/ }));
    fireEvent.change(screen.getByLabelText('Mensagem'), {
      target: { value: 'Pending send from A' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));
    await waitFor(() =>
      expect(mocks.sendMessage).toHaveBeenCalledWith({
        roomId: 'room-1',
        content: 'Pending send from A',
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /Sala Dois/ }));
    fireEvent.click(screen.getByRole('button', { name: /Sala Um/ }));
    fireEvent.change(screen.getByLabelText('Mensagem'), {
      target: { value: 'New draft in A' },
    });
    await act(async () => {
      pendingSend.resolve(message('old-send', 'room-1', 'Earlier A message'));
      await pendingSend.promise;
    });

    expect(screen.getByText('Earlier A message')).toBeInTheDocument();
    expect(screen.getByLabelText('Mensagem')).toHaveValue('New draft in A');
  });

  it('tracks pending sends independently across two rooms', async () => {
    mocks.isJseConnectEnabled.mockReturnValue(true);
    mocks.listMyRooms.mockResolvedValue([
      room('room-1', 'Sala Um'),
      room('room-2', 'Sala Dois'),
    ]);
    mocks.listMessages.mockResolvedValue([]);
    const pendingRoomOne = deferred<ReturnType<typeof message>>();
    const pendingRoomTwo = deferred<ReturnType<typeof message>>();
    mocks.sendMessage.mockImplementation(({ roomId }: { roomId: string }) =>
      roomId === 'room-1' ? pendingRoomOne.promise : pendingRoomTwo.promise,
    );

    render(<ConnectInboxPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Sala Um/ }));
    fireEvent.change(screen.getByLabelText('Mensagem'), {
      target: { value: 'Pending A' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));
    await waitFor(() => expect(mocks.sendMessage).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /Sala Dois/ }));
    fireEvent.change(screen.getByLabelText('Mensagem'), {
      target: { value: 'Pending B' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));
    await waitFor(() => expect(mocks.sendMessage).toHaveBeenCalledTimes(2));

    await act(async () => {
      pendingRoomTwo.resolve(message('sent-b', 'room-2', 'Sent B'));
      await pendingRoomTwo.promise;
    });
    fireEvent.click(screen.getByRole('button', { name: /Sala Um/ }));
    fireEvent.change(screen.getByLabelText('Mensagem'), {
      target: { value: 'Draft while A is pending' },
    });
    expect(
      screen.getByRole('button', { name: 'Enviar mensagem' }),
    ).toBeDisabled();

    await act(async () => {
      pendingRoomOne.resolve(message('sent-a', 'room-1', 'Sent A'));
      await pendingRoomOne.promise;
    });
    expect(screen.getByText('Sent A')).toBeInTheDocument();
    expect(screen.getByLabelText('Mensagem')).toHaveValue(
      'Draft while A is pending',
    );
  });
});
