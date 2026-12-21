// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSupabaseClient } from './supabase';
import { sendChatRequest } from './chat-client';
import { createChatHandler } from '../../supabase/functions/chat/index';

vi.mock('./supabase', () => ({ getSupabaseClient: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function mockInvoke(invoke: ReturnType<typeof vi.fn>) {
  vi.stubEnv('DEV', false);
  vi.mocked(getSupabaseClient).mockReturnValue({
    functions: { invoke },
  } as unknown as ReturnType<typeof getSupabaseClient>);
}

describe('public chat transport', () => {
  it.each([
    ['turn count', 'old message', 12],
    ['UTF-8 bytes', 'é'.repeat(4_000), 5],
  ])(
    'limits the latest history by %s and keeps the compatible response',
    async (_, content, count) => {
      const invoke = vi.fn().mockResolvedValue({
        data: { ok: true, reply: 'Resposta pública' },
        error: null,
      });
      mockInvoke(invoke);
      const latest = { role: 'user', content: 'Mensagem mais recente' };
      const history = Array.from({ length: 15 }, () => ({
        role: 'assistant',
        content,
      }));
      expect(await sendChatRequest([...history, latest])).toEqual({
        ok: true,
        reply: 'Resposta pública',
      });
      expect(invoke.mock.calls[0][0]).toBe('chat');
      const { body } = invoke.mock.calls[0][1];
      expect(body.messages).toHaveLength(count);
      expect(body.messages.at(-1)).toEqual(latest);
      expect(
        new TextEncoder().encode(JSON.stringify(body)).length,
      ).toBeLessThanOrEqual(32_768);
    },
  );

  it('recovers a valid question after a rejected turn through the real Edge handler', async () => {
    const fetchProvider = vi.fn();
    const handler = createChatHandler({
      fetchProvider,
      getEnv: () => undefined,
    });
    const invoke = vi.fn(async (_name: string, { body }: { body: unknown }) => {
      const response = await handler(
        new Request('https://edge.example.test/chat', {
          method: 'POST',
          headers: {
            origin: 'https://jsempregos.com.br',
            'content-type': 'application/json',
          },
          body: JSON.stringify(body),
        }),
      );
      const data = await response.json();
      return {
        data,
        error: response.ok
          ? null
          : { status: response.status, error: data.error },
      };
    });
    mockInvoke(invoke);
    const longTurn = { role: 'user', content: '😀'.repeat(2_001) };
    expect(await sendChatRequest([longTurn])).toEqual({
      ok: false,
      error: 'Envie uma mensagem com até 4.000 caracteres.',
    });
    const result = await sendChatRequest([
      longTurn,
      { role: 'user', content: 'Solicitar orçamento' },
    ]);
    expect(result).toMatchObject({
      ok: true,
      reply: expect.stringContaining('solicitar um orçamento'),
    });
    expect(invoke).toHaveBeenCalledExactlyOnceWith('chat', {
      method: 'POST',
      body: { messages: [{ role: 'user', content: 'Solicitar orçamento' }] },
    });
    expect(fetchProvider).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    'normalizes safe optional metadata (DEV=%s)',
    async (dev) => {
      const data = {
        ok: true,
        reply: 'Resposta pública',
        route: 'human',
        actions: [
          {
            type: 'navigate',
            href: '/contato',
            label: ' Contato ',
            extra: 'ignored',
          },
          { type: 'navigate', href: '//external.example', label: 'Externo' },
          {
            type: 'navigate',
            href: '/contato?next=/admin',
            label: 'Outro destino',
          },
          { type: 'navigate', href: '/admin', label: 'Admin' },
          { type: 'handoff', href: '/contato', label: 'Atendimento' },
          { type: 'navigate', href: '/servicos', label: '  ' },
        ],
      };
      mockInvoke(vi.fn().mockResolvedValue({ data, error: null }));
      vi.stubEnv('DEV', dev);
      vi.stubGlobal(
        'fetch',
        vi.fn().mockImplementation(async () => Response.json(data)),
      );
      expect(
        await sendChatRequest([{ role: 'user', content: 'Contato' }]),
      ).toEqual({
        ok: true,
        reply: 'Resposta pública',
        route: 'human',
        actions: [{ type: 'navigate', href: '/contato', label: 'Contato' }],
      });
    },
  );

  it('omits unsupported route and malformed actions without losing the legacy reply', async () => {
    mockInvoke(
      vi.fn().mockResolvedValue({
        data: {
          ok: true,
          reply: 'Resposta pública',
          route: 'admin',
          actions: { href: '/contato' },
        },
        error: null,
      }),
    );
    expect(
      await sendChatRequest([{ role: 'user', content: 'Contato' }]),
    ).toEqual({
      ok: true,
      reply: 'Resposta pública',
    });
  });
});
