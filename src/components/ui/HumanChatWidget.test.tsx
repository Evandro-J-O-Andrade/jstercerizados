import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

const mocks = vi.hoisted(() => ({
  createSession: vi.fn(),
  listMessages: vi.fn(),
  sendMessage: vi.fn(),
  supportEnabled: vi.fn(),
  sendToN8n: vi.fn(),
  useRealtimeChat: vi.fn(),
  getSupabaseClient: vi.fn(),
}));

vi.mock('@/modules/connect/public-support', () => ({
  createPublicSupportSession: mocks.createSession,
  listPublicSupportMessages: mocks.listMessages,
  sendPublicSupportMessage: mocks.sendMessage,
  isPublicSupportEnabled: mocks.supportEnabled,
}));

vi.mock('@/hooks/useRealtimeChat', () => ({
  useRealtimeChat: mocks.useRealtimeChat,
}));

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: mocks.getSupabaseClient,
}));

vi.mock('@/lib/n8n', () => ({
  sendToN8n: mocks.sendToN8n,
}));

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  motion: new Proxy({}, { get: () => 'div' }),
}));

vi.mock('@/hooks/useFocusTrap', () => ({ useFocusTrap: () => undefined }));

import { HumanChatWidget } from './HumanChatWidget';

const session = {
  roomId: 'room-1',
  visitorToken: 'visitor-token-secret',
  expiresAt: '2026-12-26T12:00:00.000Z',
  protocol: 'JSE-20261219-ABCD1234',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
  localStorage.removeItem('chat_visitor_id');
  mocks.supportEnabled.mockReturnValue(true);
  mocks.createSession.mockResolvedValue(session);
  mocks.listMessages.mockResolvedValue([]);
  mocks.sendMessage.mockImplementation(async (_session, content: string) => ({
    id: `message-${content}`,
    content,
    senderType: 'user',
    createdAt: '2026-12-19T12:00:00.000Z',
  }));
  mocks.sendToN8n.mockResolvedValue({ ok: true });
  mocks.useRealtimeChat.mockReturnValue({
    messages: [],
    room: null,
    loading: false,
    sending: false,
    error: null,
    sendMessage: vi.fn(),
  });
  mocks.getSupabaseClient.mockReturnValue({ from: vi.fn() });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('HumanChatWidget token-based public session', () => {
  it('creates a tokenized session and derives active service from an agent message', async () => {
    mocks.listMessages.mockResolvedValue([
      {
        id: 'agent-message',
        content: 'Olá, posso ajudar.',
        senderType: 'agent',
        createdAt: '2026-12-19T12:00:00.000Z',
      },
    ]);

    render(<HumanChatWidget isOpen subject="Dúvida sobre vagas" />);

    expect(await screen.findByText('Olá, posso ajudar.')).toBeInTheDocument();
    expect(screen.getByText('Em atendimento')).toBeInTheDocument();
    expect(mocks.createSession).toHaveBeenCalledWith({
      subject: 'Dúvida sobre vagas',
      name: undefined,
      email: undefined,
    });
    expect(mocks.listMessages).toHaveBeenCalledWith(session);
    expect(mocks.useRealtimeChat).not.toHaveBeenCalled();
    expect(mocks.getSupabaseClient).not.toHaveBeenCalled();
    expect(localStorage.getItem('chat_visitor_id')).toBeNull();

    const handoffPayload = mocks.sendToN8n.mock.calls[0]?.[0];
    expect(handoffPayload).toMatchObject({
      roomId: session.roomId,
      protocol: session.protocol,
      subject: 'Dúvida sobre vagas',
    });
    expect(handoffPayload).not.toHaveProperty('visitorToken');
  });

  it('fails closed when public support is disabled', async () => {
    mocks.supportEnabled.mockReturnValue(false);

    render(<HumanChatWidget isOpen />);

    expect(
      await screen.findByText(/temporariamente indisponível/i),
    ).toBeInTheDocument();
    expect(mocks.createSession).not.toHaveBeenCalled();
    expect(mocks.sendToN8n).not.toHaveBeenCalled();
    expect(
      screen.getByRole('textbox', {
        name: /mensagem para atendimento humano/i,
      }),
    ).toBeDisabled();
  });

  it('retries session creation after an unavailable response', async () => {
    mocks.createSession
      .mockRejectedValueOnce(
        new Error('Atendimento público indisponível no momento.'),
      )
      .mockResolvedValueOnce(session);

    render(<HumanChatWidget isOpen />);

    expect(
      await screen.findByText(/temporariamente indisponível/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitFor(() => expect(mocks.createSession).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(
        screen.queryByText(/temporariamente indisponível/i),
      ).not.toBeInTheDocument(),
    );
  });

  it('sends visitor messages only through the tokenized transport', async () => {
    render(<HumanChatWidget isOpen />);
    const textbox = screen.getByRole('textbox', {
      name: /mensagem para atendimento humano/i,
    });
    await waitFor(() => expect(mocks.createSession).toHaveBeenCalledTimes(1));

    fireEvent.change(textbox, { target: { value: 'Preciso de ajuda.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));

    await waitFor(() =>
      expect(mocks.sendMessage).toHaveBeenCalledWith(
        session,
        'Preciso de ajuda.',
      ),
    );
    expect(await screen.findByText('Preciso de ajuda.')).toBeInTheDocument();
    expect(mocks.getSupabaseClient).not.toHaveBeenCalled();
    expect(mocks.useRealtimeChat).not.toHaveBeenCalled();
  });

  it('polls only while open and cancels the next poll after closing', async () => {
    vi.useFakeTimers();
    const { rerender } = render(<HumanChatWidget isOpen />);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mocks.createSession).toHaveBeenCalledTimes(1);
    expect(mocks.listMessages).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(mocks.listMessages).toHaveBeenCalledTimes(2);

    rerender(<HumanChatWidget isOpen={false} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9000);
    });
    expect(mocks.listMessages).toHaveBeenCalledTimes(2);
  });
});
