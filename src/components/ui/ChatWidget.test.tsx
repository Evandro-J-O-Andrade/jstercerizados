import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatWidget } from './ChatWidget';

Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  motion: new Proxy({}, { get: () => 'div' }),
}));

vi.mock('@/hooks/useFocusTrap', () => ({ useFocusTrap: () => undefined }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function openPublicChat(onRequestHuman?: () => void) {
  const request = vi.fn<typeof fetch>();
  vi.stubEnv('DEV', true);
  vi.stubGlobal('fetch', request);
  render(<ChatWidget isOpen onRequestHuman={onRequestHuman} />);
  const input = screen.getByRole('textbox', {
    name: /mensagem para assistente/i,
  });
  const send = (text: string) => {
    fireEvent.change(input, { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));
  };
  return { request, input, send };
}

describe('ChatWidget public routing', () => {
  it.each(['ai', undefined])(
    'displays a free-text reply (route: %s)',
    async (route) => {
      const { request, send } = openPublicChat();
      request.mockResolvedValueOnce(
        Response.json({ ok: true, reply: 'Resposta institucional.', route }),
      );
      send('Como vocês apoiam minha equipe?');

      expect(
        await screen.findByText('Resposta institucional.'),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Sou candidato' }),
      ).toBeInTheDocument();
    },
  );

  it('renders only public navigation actions validated by the client', async () => {
    const { request, send } = openPublicChat();
    request.mockResolvedValueOnce(
      Response.json({
        ok: true,
        reply: 'Conheça nossos serviços.',
        route: 'action',
        actions: [
          { type: 'navigate', label: ' Ver serviços ', href: '/servicos' },
          { type: 'navigate', label: 'Destino externo', href: '//example.org' },
          { type: 'navigate', label: 'Área restrita', href: '/admin' },
        ],
      }),
    );
    send('Onde vejo os serviços?');

    expect(
      await screen.findByRole('link', { name: 'Ver serviços' }),
    ).toHaveAttribute('href', '/servicos');
    expect(
      screen.queryByRole('link', { name: /destino externo|área restrita/i }),
    ).not.toBeInTheDocument();
  });

  it.each([false, true])(
    'opens human chat on the human route without showing the backend reply as confirmation (action: %s)',
    async (hasAction) => {
      const onRequestHuman = vi.fn();
      const { request, send } = openPublicChat(onRequestHuman);
      request.mockResolvedValueOnce(
        Response.json({
          ok: true,
          route: 'human',
          reply: 'Um atendente foi acionado.',
          ...(hasAction && {
            actions: [
              {
                type: 'navigate',
                href: '/contato',
                label: 'Formulário de contato',
              },
            ],
          }),
        }),
      );
      send('Me passe para um atendente, por favor.');

      await waitFor(() => expect(onRequestHuman).toHaveBeenCalledTimes(1));
      expect(
        screen.queryByRole('link', { name: /formulário de contato/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(/atendente foi acionado/i),
      ).not.toBeInTheDocument();
      expect(onRequestHuman.mock.calls[0][0]).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            role: 'user',
            content: 'Me passe para um atendente, por favor.',
          }),
        ]),
      );
    },
  );

  it('retries a transport failure without duplicating the sent turn', async () => {
    const { request, send, input } = openPublicChat();
    const question = 'Como funciona a assessoria?';
    let rejectRequest!: (error: Error) => void;
    request.mockImplementationOnce(
      () =>
        new Promise<Response>((_, reject) => {
          rejectRequest = reject;
        }),
    );
    request.mockResolvedValueOnce(
      Response.json({ ok: true, reply: 'Resposta recuperada.' }),
    );
    send(question);
    fireEvent.change(input, { target: { value: 'Rascunho' } });
    const sendWasDisabled = (
      screen.getByRole('button', {
        name: 'Enviar mensagem',
      }) as HTMLButtonElement
    ).disabled;
    rejectRequest(new Error('Tempo limite do chat excedido.'));

    expect(
      await screen.findByText(/não consegui responder/i),
    ).toBeInTheDocument();
    expect(sendWasDisabled).toBe(true);
    expect(
      screen.queryByText(/atendente irá te responder/i),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Resposta recuperada.')).toBeInTheDocument();
    expect(screen.getAllByText(question)).toHaveLength(1);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][1]?.body).toBe(request.mock.calls[0][1]?.body);
    expect(input).toHaveValue('Rascunho');
  });

  it('keeps oversized text editable and sends only the corrected turn', async () => {
    const { request, input, send } = openPublicChat();
    const oversized = '😀'.repeat(2_001);
    request.mockResolvedValueOnce(
      Response.json({ ok: true, reply: 'Mensagem recebida.' }),
    );
    send(oversized);

    expect(screen.getByRole('alert')).toHaveTextContent(/4\.000 caracteres/i);
    expect(input).toHaveValue(oversized);
    expect(request).not.toHaveBeenCalled();

    send('😀'.repeat(2_000));
    expect(await screen.findByText('Mensagem recebida.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const { messages } = JSON.parse(request.mock.calls[0][1]?.body as string);
    expect(
      messages.filter(({ role }: { role: string }) => role === 'user'),
    ).toEqual([{ role: 'user', content: '😀'.repeat(2_000) }]);
  });
});

describe('ChatWidget guided flow', () => {
  it.each(['initial', 'candidate', 'company', 'human', 'error'])(
    'keeps menu entries navigation-only and human entries opening human chat (%s)',
    async (state) => {
      const onRequestHuman = vi.fn();
      const { request, input, send } = openPublicChat(onRequestHuman);

      if (state === 'candidate' || state === 'company') {
        const option = state === 'candidate' ? 'Sou candidato' : 'Sou empresa';
        fireEvent.click(screen.getByRole('button', { name: option }));
      }

      if (state === 'human') {
        request.mockResolvedValueOnce(
          Response.json({
            ok: true,
            route: 'human',
            reply: 'Um atendente foi notificado.',
          }),
        );
        send('Quero falar com a equipe.');
        await waitFor(() => expect(onRequestHuman).toHaveBeenCalledTimes(1));
      }

      if (state === 'error') {
        request.mockRejectedValueOnce(new Error('offline'));
        send('Como funciona a assessoria?');
        await screen.findByRole('alert');
      }

      fireEvent.change(input, { target: { value: 'Rascunho não enviado' } });
      const humanEntries = screen.getAllByRole('button', {
        name: /Falar com (atendimento humano|atendente humano)/i,
      });
      for (const entry of humanEntries) {
        fireEvent.click(entry);

        expect(onRequestHuman).toHaveBeenCalled();
        expect(entry).not.toHaveAttribute('href');
      }
      expect(request).toHaveBeenCalledTimes(
        state === 'human' || state === 'error' ? 1 : 0,
      );
      expect(input).toHaveValue('Rascunho não enviado');
      expect(
        screen.queryByText(
          /atendente foi notificado|atendente será notificado|atendente irá te responder/i,
        ),
      ).not.toBeInTheDocument();
    },
  );

  it('keeps candidate registration available when the AI is unavailable', async () => {
    render(<ChatWidget isOpen />);

    fireEvent.click(screen.getByRole('button', { name: 'Sou candidato' }));

    expect(await screen.findByText(/área de candidato/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /como cadastro meu curr/i }),
    );

    expect(
      (await screen.findAllByText(/cadastrar seu currículo/i)).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole('link', { name: /cadastrar currículo/i }),
    ).toHaveAttribute('href', '/cadastro/candidato');
    expect(
      screen.getByRole('link', { name: /já tenho cadastro|fazer login/i }),
    ).toHaveAttribute('href', '/entrar/candidato');
    expect(
      screen.getByRole('button', { name: /voltar ao menu/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText('how_to_register')).not.toBeInTheDocument();
  });

  it('uses the human label for every submenu selection and returns to the menu', async () => {
    render(<ChatWidget isOpen />);

    fireEvent.click(screen.getByRole('button', { name: 'Sou candidato' }));
    fireEvent.click(
      await screen.findByRole('button', { name: /onde vejo as vagas/i }),
    );

    expect(
      await screen.findByRole('link', { name: /ir para vagas|ver vagas/i }),
    ).toHaveAttribute('href', '/vagas');
    expect(screen.queryByText('where_to_see_jobs')).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: /voltar ao menu/i }),
    ).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /voltar ao menu/i }));
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Sou empresa' }),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByRole('button', { name: 'Sou candidato' }),
    ).toBeInTheDocument();
  });
});
