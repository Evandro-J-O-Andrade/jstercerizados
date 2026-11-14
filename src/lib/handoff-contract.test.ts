import { describe, it, expect, vi } from 'vitest';
import {
  buildHandoffEnvelope,
  createIdempotencyKey,
  createSupabaseIdempotencyStore,
  deliverHandoff,
  hashHandoffPayload,
  isValidHandoffPayload,
  postToN8n,
  stampHandoffPayload,
  type HandoffIdempotencyStore,
} from './handoff-contract';

describe('handoff-contract', () => {
  it('gera chave de idempotência única', () => {
    const a = createIdempotencyKey();
    const b = createIdempotencyKey();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThan(0);
  });

  it('remove campos carimbados pelo servidor do envelope do cliente', () => {
    const envelope = buildHandoffEnvelope({
      nome: 'Maria',
      sentAt: '2000-01-01T00:00:00Z',
      source: 'website',
    });

    expect(envelope.nome).toBe('Maria');
    expect(envelope.sentAt).toBeUndefined();
    expect(envelope.source).toBeUndefined();
    expect(typeof envelope.idempotencyKey).toBe('string');
  });

  it('valida payload: rejeita nulo, array e vazio; aceita objeto', () => {
    expect(isValidHandoffPayload(null)).toBe(false);
    expect(isValidHandoffPayload([])).toBe(false);
    expect(isValidHandoffPayload('texto')).toBe(false);
    expect(isValidHandoffPayload({})).toBe(false);
    expect(isValidHandoffPayload({ a: 1 })).toBe(true);
  });

  it('carimba sentAt/source no servidor e preserva a idempotencyKey', () => {
    const stamped = stampHandoffPayload(
      { nome: 'Maria', idempotencyKey: 'abc-123' },
      'website-dev',
    );

    expect(stamped.idempotencyKey).toBe('abc-123');
    expect(stamped.source).toBe('website-dev');
    expect(typeof stamped.sentAt).toBe('string');
    expect(new Date(stamped.sentAt as string).toString()).not.toBe(
      'Invalid Date',
    );
  });

  it('gera idempotencyKey quando ausente', () => {
    const stamped = stampHandoffPayload({ nome: 'Maria' }, 'website');
    expect(typeof stamped.idempotencyKey).toBe('string');
    expect(stamped.idempotencyKey.length).toBeGreaterThan(0);
  });

  it('publica no n8n e retorna ok', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 200 }));

    const result = await postToN8n('https://n8n.test/hook', { a: 1 }, 'segredo', {
      fetchImpl,
    });

    expect(result).toEqual({ ok: true, code: 'ok' });
    const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers['x-n8n-secret']).toBe('segredo');
  });

  it('não retenta em 4xx', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 422 }));

    const result = await postToN8n('https://n8n.test/hook', { a: 1 }, undefined, {
      fetchImpl,
    });

    expect(result.ok).toBe(false);
    expect(result.code).toBe('upstream_error');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('retenta em 5xx e falha após esgotar tentativas', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 503 }));

    const result = await postToN8n('https://n8n.test/hook', { a: 1 }, undefined, {
      fetchImpl,
      retries: 1,
    });

    expect(result.ok).toBe(false);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('retorna ok após 5xx seguido de sucesso', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 500 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));

    const result = await postToN8n('https://n8n.test/hook', { a: 1 }, undefined, {
      fetchImpl,
      retries: 2,
    });

    expect(result.ok).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('envia a idempotencyKey como cabeçalho para deduplicação no n8n', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 200 }));

    await postToN8n(
      'https://n8n.test/hook',
      { a: 1, idempotencyKey: 'chave-1' },
      undefined,
      { fetchImpl },
    );

    const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers['x-idempotency-key']).toBe('chave-1');
  });

  it('timeout: aborta tentativa que nunca responde e retorna upstream_error', async () => {
    vi.useFakeTimers();
    try {
      const fetchImpl = vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new Error('aborted'));
            });
          }),
      );

      const promise = postToN8n('https://n8n.test/hook', { a: 1 }, undefined, {
        fetchImpl,
        retries: 0,
        timeoutMs: 50,
      });

      await vi.advanceTimersByTimeAsync(60);
      const result = await promise;

      expect(result.ok).toBe(false);
      expect(result.message).toContain('Timeout de 50ms');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('handoff — deduplicação por idempotência', () => {
  function createStore(
    overrides: Partial<HandoffIdempotencyStore> = {},
  ): HandoffIdempotencyStore {
    return {
      claim: vi.fn(async () => 'claimed' as const),
      complete: vi.fn(async () => undefined),
      ...overrides,
    };
  }

  it('não reenvia ao n8n quando a entrega já foi processada (duplicate)', async () => {
    const store = createStore({ claim: vi.fn(async () => 'duplicate' as const) });
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 200 }));

    const result = await deliverHandoff({
      webhookUrl: 'https://n8n.test/hook',
      body: { nome: 'Maria', idempotencyKey: 'chave-1' },
      source: 'website',
      store,
      fetchImpl,
    });

    expect(result.ok).toBe(true);
    expect(result.code).toBe('duplicate');
    expect(result.deduplicated).toBe(true);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('não reenvia quando há entrega em curso (in_flight)', async () => {
    const store = createStore({ claim: vi.fn(async () => 'in_flight' as const) });
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 200 }));

    const result = await deliverHandoff({
      webhookUrl: 'https://n8n.test/hook',
      body: { nome: 'Maria', idempotencyKey: 'chave-1' },
      source: 'website',
      store,
      fetchImpl,
    });

    expect(result.ok).toBe(false);
    expect(result.message).toContain('processamento');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('registra a entrega como concluída após sucesso', async () => {
    const store = createStore();
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 200 }));

    const result = await deliverHandoff({
      webhookUrl: 'https://n8n.test/hook',
      body: { nome: 'Maria', idempotencyKey: 'chave-1' },
      source: 'website',
      store,
      fetchImpl,
    });

    expect(result.ok).toBe(true);
    expect(store.complete).toHaveBeenCalledWith({
      key: 'chave-1',
      delivered: true,
      error: null,
    });
  });

  it('registra falha quando o n8n responde 5xx', async () => {
    const store = createStore();
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 503 }));

    const result = await deliverHandoff({
      webhookUrl: 'https://n8n.test/hook',
      body: { nome: 'Maria', idempotencyKey: 'chave-1' },
      source: 'website',
      store,
      fetchImpl,
      retries: 0,
    });

    expect(result.ok).toBe(false);
    expect(store.complete).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'chave-1', delivered: false }),
    );
  });

  it('gera e propaga idempotencyKey quando o corpo não tem uma', async () => {
    const store = createStore();
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 200 }));
    const body: Record<string, unknown> = { nome: 'Maria' };

    await deliverHandoff({
      webhookUrl: 'https://n8n.test/hook',
      body,
      source: 'website',
      store,
      fetchImpl,
    });

    expect(typeof body.idempotencyKey).toBe('string');
    expect(store.claim).toHaveBeenCalledWith(
      expect.objectContaining({ key: body.idempotencyKey }),
    );
  });

  it('degrada para envio normal quando o store falha (formulário não pode parar)', async () => {
    const store = createStore({
      claim: vi.fn(async () => {
        throw new Error('tabela ausente');
      }),
      complete: vi.fn(async () => {
        throw new Error('tabela ausente');
      }),
    });
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 200 }));

    const result = await deliverHandoff({
      webhookUrl: 'https://n8n.test/hook',
      body: { nome: 'Maria', idempotencyKey: 'chave-1' },
      source: 'website',
      store,
      fetchImpl,
    });

    expect(result.ok).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe('createSupabaseIdempotencyStore', () => {
  it('mapeia claim_status do banco para o contrato', async () => {
    const rpc = vi.fn(async (fn: string) => ({
      data:
        fn === 'claim_handoff_idempotency'
          ? [{ claim_status: 'duplicate', attempts: 2 }]
          : null,
      error: null,
    }));

    const store = createSupabaseIdempotencyStore({ rpc });
    const status = await store!.claim({
      key: 'chave-1',
      source: 'website',
      requestHash: 'abcd1234',
    });

    expect(status).toBe('duplicate');
    expect(rpc).toHaveBeenCalledWith('claim_handoff_idempotency', {
      p_key: 'chave-1',
      p_source: 'website',
      p_request_hash: 'abcd1234',
    });
  });

  it('propaga erro da rpc para o chamador decidir a degradação', async () => {
    const rpc = vi.fn(async () => ({
      data: null,
      error: { message: 'permission denied' },
    }));

    const store = createSupabaseIdempotencyStore({ rpc });

    await expect(
      store!.claim({ key: 'chave-1', source: 'website' }),
    ).rejects.toThrow('permission denied');
  });

  it('retorna null quando não há cliente', () => {
    expect(createSupabaseIdempotencyStore(null)).toBeNull();
  });
});

describe('hashHandoffPayload', () => {
  it('é determinístico e curto', () => {
    const a = hashHandoffPayload({ nome: 'Maria', cidade: 'Santos' });
    const b = hashHandoffPayload({ cidade: 'Santos', nome: 'Maria' });
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}$/);
  });

  it('muda quando o conteúdo muda', () => {
    expect(hashHandoffPayload({ nome: 'Maria' })).not.toBe(
      hashHandoffPayload({ nome: 'João' }),
    );
  });
});