import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  findWaitingRooms: vi.fn(),
  findActiveRooms: vi.fn(),
  assignOperator: vi.fn(),
  releaseRoom: vi.fn(),
  closeRoom: vi.fn(),
}));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: mocks.useAuth }));
vi.mock('@/repositories/chat.repository', () => ({
  chatRepository: {
    findWaitingRooms: mocks.findWaitingRooms,
    findActiveRooms: mocks.findActiveRooms,
    assignOperator: mocks.assignOperator,
    releaseRoom: mocks.releaseRoom,
    closeRoom: mocks.closeRoom,
  },
}));
vi.mock('@/modules/suporte/components/OperatorChatPanel', async () => {
  const React = await import('react');
  return {
    OperatorChatPanel: ({ room }: { room: { id: string } }) =>
      React.createElement(
        'div',
        { 'data-testid': 'operator-panel' },
        `Conversa aberta: ${room.id}`,
      ),
  };
});

import { ChatQueuePage } from './ChatQueuePage';

const waitingRoom = {
  id: 'room-1',
  tenantId: 'tenant-1',
  visitorId: 'visitor-1',
  subject: 'Dúvida sobre vaga',
  status: 'waiting' as const,
  area: 'suporte',
  assignedTo: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const activeRoom = {
  ...waitingRoom,
  id: 'room-2',
  subject: 'Retomar atendimento',
  status: 'active' as const,
  assignedTo: 'op-1',
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ChatQueuePage />
    </MemoryRouter>,
  );
}

describe('ChatQueuePage — atribuição e abertura da conversa', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({
      currentTenantId: 'tenant-1',
      user: { id: 'op-1' },
    });
    mocks.findWaitingRooms.mockResolvedValue([waitingRoom]);
    mocks.findActiveRooms.mockResolvedValue([]);
    mocks.assignOperator.mockResolvedValue({ ...activeRoom, id: 'room-1' });
    mocks.releaseRoom.mockResolvedValue(undefined);
    mocks.closeRoom.mockResolvedValue(undefined);
  });

  it('atribuição bem-sucedida abre a conversa do operador', async () => {
    renderPage();

    const subject = await screen.findByText('Dúvida sobre vaga');
    expect(subject).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Assumir atendimento' }),
    );

    expect(await screen.findByTestId('operator-panel')).toHaveTextContent(
      'Conversa aberta: room-1',
    );
    expect(mocks.assignOperator).toHaveBeenCalledWith(
      'room-1',
      'op-1',
      'tenant-1',
    );
  });

  it('atribuição perdida (outro operador assumiu) avisa e não abre conversa', async () => {
    mocks.assignOperator.mockRejectedValue(
      new Error(
        'Sala já foi assumida por outro operador ou não está disponível',
      ),
    );
    mocks.findWaitingRooms
      .mockResolvedValueOnce([waitingRoom])
      .mockResolvedValue([]);

    renderPage();
    await screen.findByText('Dúvida sobre vaga');
    fireEvent.click(
      screen.getByRole('button', { name: 'Assumir atendimento' }),
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByTestId('operator-panel')).not.toBeInTheDocument();
    // Fila recarregada após a falha
    await waitFor(() =>
      expect(mocks.findWaitingRooms).toHaveBeenCalledTimes(2),
    );
  });

  it('retomar sala ativa abre a conversa correspondente', async () => {
    mocks.findWaitingRooms.mockResolvedValue([]);
    mocks.findActiveRooms.mockResolvedValue([activeRoom]);

    renderPage();

    const row = await screen.findByText('Retomar atendimento');
    fireEvent.click(row);

    expect(await screen.findByTestId('operator-panel')).toHaveTextContent(
      'Conversa aberta: room-2',
    );
  });
});
