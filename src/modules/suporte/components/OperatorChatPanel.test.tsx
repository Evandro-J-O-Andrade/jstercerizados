import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

const mocks = vi.hoisted(() => ({
  useRealtimeChat: vi.fn(),
  sendMessage: vi.fn(async () => true),
}));

vi.mock('@/hooks/useRealtimeChat', () => ({
  useRealtimeChat: mocks.useRealtimeChat,
}));

import { OperatorChatPanel } from './OperatorChatPanel';
import type { ChatRoom } from '@/types/chat';

const room: ChatRoom = {
  id: 'room-1',
  visitorId: 'visitor-123',
  agentId: 'op-1',
  status: 'active',
  subject: 'Ajuda com cadastro',
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:05:00.000Z',
};

function setupHook() {
  mocks.useRealtimeChat.mockReturnValue({
    messages: [
      {
        id: 'msg-1',
        roomId: 'room-1',
        role: 'user',
        content: 'Preciso de ajuda',
        createdAt: '2026-12-11T10:01:00.000Z',
      },
      {
        id: 'msg-2',
        roomId: 'room-1',
        role: 'agent',
        content: 'Claro, já vou verificar.',
        createdAt: '2026-12-11T10:02:00.000Z',
      },
    ],
    room: null,
    loading: false,
    sending: false,
    error: null,
    sendMessage: mocks.sendMessage,
    closeRoom: vi.fn(),
  });
}

describe('OperatorChatPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.sendMessage.mockResolvedValue(true);
    setupHook();
  });

  it('usa senderRole agent e distingue visitante de operador no histórico', async () => {
    render(
      <OperatorChatPanel
        room={room}
        onClose={vi.fn()}
        onRelease={vi.fn(async () => true)}
        onCloseRoom={vi.fn(async () => true)}
      />,
    );

    expect(mocks.useRealtimeChat).toHaveBeenCalledWith('room-1', 'agent');
    expect(await screen.findByText('Preciso de ajuda')).toBeInTheDocument();
    expect(screen.getByText('Visitante')).toBeInTheDocument();
    expect(screen.getByText('Você (operador)')).toBeInTheDocument();
  });

  it('envia a resposta do operador pelo contrato do hook', async () => {
    render(
      <OperatorChatPanel
        room={room}
        onClose={vi.fn()}
        onRelease={vi.fn(async () => true)}
        onCloseRoom={vi.fn(async () => true)}
      />,
    );

    fireEvent.change(screen.getByLabelText('Mensagem para visitante'), {
      target: { value: 'Resposta ao visitante' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));

    await waitFor(() =>
      expect(mocks.sendMessage).toHaveBeenCalledWith('Resposta ao visitante'),
    );
  });

  it('liberar sem sucesso mantém o painel aberto (sem falso sucesso)', async () => {
    const onClose = vi.fn();
    render(
      <OperatorChatPanel
        room={room}
        onClose={onClose}
        onRelease={vi.fn(async () => false)}
        onCloseRoom={vi.fn(async () => true)}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Liberar' }));

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Liberar' }),
      ).not.toBeDisabled(),
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('liberar com sucesso fecha o painel', async () => {
    const onClose = vi.fn();
    const onRelease = vi.fn(async () => true);
    render(
      <OperatorChatPanel
        room={room}
        onClose={onClose}
        onRelease={onRelease}
        onCloseRoom={vi.fn(async () => true)}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Liberar' }));

    expect(onRelease).toHaveBeenCalledWith('room-1');
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('encerrar sem sucesso mantém o painel aberto', async () => {
    const onClose = vi.fn();
    render(
      <OperatorChatPanel
        room={room}
        onClose={onClose}
        onRelease={vi.fn(async () => true)}
        onCloseRoom={vi.fn(async () => false)}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Encerrar' }));

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Encerrar' }),
      ).not.toBeDisabled(),
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
