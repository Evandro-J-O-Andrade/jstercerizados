// @vitest-environment node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';

// Executa o entry point REAL da Edge proposta (transpilado, sem porta/rede/
// banco) substituindo apenas serve/createClient, no mesmo padrão do teste
// comportamental de create-chat-room. Prova em runtime: posse por token,
// compare aplicado, tenant/role derivados no servidor, ciclo de vida
// (expiração/revogação/encerramento), abuso (429) e ausência de segredos
// em logs/respostas. NÃO prova timing — apenas resultados.

const code = ts.transpileModule(
  readFileSync(
    new URL(
      '../../supabase/proposals/functions/chat-room-messages/index.ts',
      import.meta.url,
    ),
    'utf8',
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  },
).outputText;

const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

const tokenA = 'visitor-token-a-0123456789abcdef0123456789abcdef';
const tokenB = 'visitor-token-b-0123456789abcdef0123456789abcdef';
const TENANT_A = '11111111-1111-4111-8111-111111111111';
const ROOM_A = '22222222-2222-4222-8222-222222222222';
const ROOM_B = '33333333-3333-4333-8333-333333333333';

const futureExpiry = new Date(Date.now() + 24 * 3600_000).toISOString();
const pastExpiry = new Date(Date.now() - 1000).toISOString();

function roomRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ROOM_A,
    tenant_id: TENANT_A,
    status: 'active',
    visitor_token_hash: sha256(tokenA),
    visitor_token_expires_at: futureExpiry,
    ...overrides,
  };
}

const sampleMessages = [
  {
    id: 'm1',
    room_id: ROOM_A,
    sender_type: 'user',
    sender_person_id: null,
    content: 'Preciso de ajuda',
    metadata: {},
    created_at: '2026-12-12T10:00:00Z',
  },
  {
    id: 'm2',
    room_id: ROOM_A,
    sender_type: 'agent',
    sender_person_id: '44444444-4444-4444-8444-444444444444',
    content: 'Claro, posso ajudar.',
    metadata: {},
    created_at: '2026-12-12T10:01:00Z',
  },
];

type Scenario = {
  room?: ReturnType<typeof roomRow> | null;
  roomError?: unknown;
  messages?: unknown[];
  insertError?: unknown;
};

function setup(scenario: Scenario = {}) {
  const inserted: Record<string, unknown>[] = [];
  const maybeSingle = vi.fn(async () => ({
    data: scenario.room === undefined ? roomRow() : scenario.room,
    error: scenario.roomError ?? null,
  }));
  const roomEq = vi.fn(() => ({ maybeSingle }));

  const messagesBuilder = {
    select: () => messagesBuilder,
    eq: () => messagesBuilder,
    order: async () => ({
      data: scenario.messages ?? sampleMessages,
      error: null,
    }),
  };

  const insert = vi.fn((payload: Record<string, unknown>) => {
    inserted.push(payload);
    return {
      select: () => ({
        single: async () => ({
          data: scenario.insertError
            ? null
            : {
                id: 'm-new',
                room_id: payload.room_id,
                sender_type: payload.sender_type,
                sender_person_id: payload.sender_person_id,
                content: payload.content,
                metadata: payload.metadata,
                created_at: '2026-12-12T10:02:00Z',
              },
          error: scenario.insertError ?? null,
        }),
      }),
    };
  });

  const createClient = () => ({
    from(table: string) {
      if (table === 'chat_rooms') return { select: () => ({ eq: roomEq }) };
      if (table === 'chat_messages') {
        return {
          select: () => messagesBuilder,
          insert,
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  });

  const consoleSpy = {
    error: vi.fn(),
    log: vi.fn(),
    warn: vi.fn(),
  };

  let handler: ((req: Request) => Promise<Response>) | undefined;
  const modules: Record<string, unknown> = {
    'https://deno.land/std@0.168.0/http/server.ts': {
      serve(h: (req: Request) => Promise<Response>) {
        handler = h;
      },
    },
    'https://esm.sh/@supabase/supabase-js@2': { createClient },
    '@supabase/supabase-js': { createClient },
  };

  runInNewContext(code, {
    exports: {},
    require(name: string) {
      if (Object.hasOwn(modules, name)) return modules[name];
      throw new Error(`Unexpected module: ${name}`);
    },
    Deno: {
      env: {
        get: (name: string) =>
          name === 'SUPABASE_URL'
            ? 'https://database.example.test'
            : name === 'SUPABASE_SERVICE_ROLE_KEY'
              ? 'test-service-key'
              : undefined,
      },
    },
    console: consoleSpy,
    URL,
    Request,
    Response,
    crypto: globalThis.crypto,
    TextEncoder,
  });

  if (!handler) throw new Error('No handler registered');

  const call = (req: Request) =>
    (handler as (r: Request) => Promise<Response>)(req);
  const post = (
    body: Record<string, unknown>,
    token: string | null = tokenA,
    ip = '203.0.113.10',
  ) =>
    call(
      new Request('https://edge.example.test/chat-room-messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': ip,
          ...(token === null ? {} : { 'x-chat-visitor-token': token }),
        },
        body: JSON.stringify(body),
      }),
    );
  const get = (
    roomId: string,
    token: string | null = tokenA,
    ip = '203.0.113.10',
  ) =>
    call(
      new Request(
        `https://edge.example.test/chat-room-messages?roomId=${roomId}`,
        {
          method: 'GET',
          headers: {
            'x-forwarded-for': ip,
            ...(token === null ? {} : { 'x-chat-visitor-token': token }),
          },
        },
      ),
    );

  return { post, get, inserted, maybeSingle, consoleSpy };
}

describe('chat-room-messages (proposta) — comportamento em runtime', () => {
  it('aceita o token correto e grava autoria canônica fixa, ignorando campos forjados do corpo', async () => {
    const { post, inserted } = setup();

    const response = await post({
      roomId: ROOM_A,
      content: '  Olá, preciso de ajuda  ',
      tenant_id: 'tenant-forjado',
      sender_type: 'agent',
      sender_person_id: '99999999-9999-4999-8999-999999999999',
      role: 'agent',
    });

    expect(response.status).toBe(201);
    expect(inserted).toEqual([
      {
        room_id: ROOM_A,
        sender_type: 'user',
        sender_person_id: null,
        content: 'Olá, preciso de ajuda',
        metadata: {},
      },
    ]);
  });

  it.each([
    [
      'token errado de mesmo tamanho',
      'visitor-token-x-0123456789abcdef0123456789abcdef',
    ],
    ['token errado curto', 'curto'],
    ['token de outra sala', tokenB],
  ])('rejeita %s com 401 e não grava', async (_label, wrongToken) => {
    const { post, inserted } = setup();

    const response = await post(
      { roomId: ROOM_A, content: 'segredo-forjado' },
      wrongToken,
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      ok: false,
      error: 'invalid_visitor_token',
    });
    expect(inserted).toHaveLength(0);
  });

  it('responde o mesmo 401 para sala inexistente, sem oráculo de existência', async () => {
    const wrong = await setup().post(
      { roomId: ROOM_A, content: 'x' },
      'token-errado',
    );
    const wrongBody = await wrong.clone().json();

    const unknown = await setup({ room: null }).post(
      { roomId: ROOM_A, content: 'x' },
      tokenA,
    );

    expect(unknown.status).toBe(401);
    expect(await unknown.json()).toEqual(wrongBody);
  });

  it('sem header de token, nega sem consultar a sala', async () => {
    const { post, inserted, maybeSingle } = setup();

    const response = await post({ roomId: ROOM_A, content: 'x' }, null);

    expect(response.status).toBe(401);
    expect(maybeSingle).not.toHaveBeenCalled();
    expect(inserted).toHaveLength(0);
  });

  it('GET autorizado devolve histórico e apenas id/status da sala (sem hash)', async () => {
    const { get } = setup();

    const response = await get(ROOM_A);
    const text = await response.clone().text();
    const body = JSON.parse(text);

    expect(response.status).toBe(200);
    expect(body.room).toEqual({ id: ROOM_A, status: 'active' });
    expect(body.messages).toHaveLength(2);
    expect(text).not.toContain(sha256(tokenA));
    expect(text).not.toContain('visitor_token_hash');
  });

  it('token da sala A não acessa a sala B, mesmo conhecendo o identificador', async () => {
    const roomB = roomRow({
      id: ROOM_B,
      visitor_token_hash: sha256(tokenB),
    });
    const { get } = setup({ room: roomB });

    const response = await get(ROOM_B, tokenA);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      ok: false,
      error: 'invalid_visitor_token',
    });
  });

  it('sala encerrada: escrita retorna 409; leitura do histórico segue até expirar', async () => {
    const { post, get, inserted } = setup({
      room: roomRow({ status: 'closed' }),
    });

    const write = await post({ roomId: ROOM_A, content: 'ainda posso?' });
    expect(write.status).toBe(409);
    expect(await write.json()).toEqual({ ok: false, error: 'room_closed' });
    expect(inserted).toHaveLength(0);

    const read = await get(ROOM_A);
    expect(read.status).toBe(200);
  });

  it('token expirado ou revogado (hash nulo) retorna o mesmo 401', async () => {
    const expired = await setup({
      room: roomRow({ visitor_token_expires_at: pastExpiry }),
    }).post({
      roomId: ROOM_A,
      content: 'x',
    });
    expect(expired.status).toBe(401);
    expect(await expired.json()).toEqual({
      ok: false,
      error: 'invalid_visitor_token',
    });

    const revoked = await setup({
      room: roomRow({ visitor_token_hash: null }),
    }).post({
      roomId: ROOM_A,
      content: 'x',
    });
    expect(revoked.status).toBe(401);
    expect(await revoked.json()).toEqual({
      ok: false,
      error: 'invalid_visitor_token',
    });
  });

  it('expiração ausente ou inválida com hash presente nega (fail-closed)', async () => {
    const missing = await setup({
      room: roomRow({ visitor_token_expires_at: null }),
    }).post({
      roomId: ROOM_A,
      content: 'x',
    });
    expect(missing.status).toBe(401);
    expect(await missing.json()).toEqual({
      ok: false,
      error: 'invalid_visitor_token',
    });

    const invalid = await setup({
      room: roomRow({ visitor_token_expires_at: 'not-a-date' }),
    }).post({
      roomId: ROOM_A,
      content: 'x',
    });
    expect(invalid.status).toBe(401);
    expect(await invalid.json()).toEqual({
      ok: false,
      error: 'invalid_visitor_token',
    });
  });

  it('conteúdo vazio ou acima do limite retorna 400 sem gravar', async () => {
    const { post, inserted } = setup();

    expect((await post({ roomId: ROOM_A, content: '   ' })).status).toBe(400);
    expect(
      (await post({ roomId: ROOM_A, content: 'a'.repeat(4001) })).status,
    ).toBe(400);
    expect(inserted).toHaveLength(0);
  });

  it('erro de lookup por schema retorna 503 chat_schema_unavailable', async () => {
    const { post } = setup({
      roomError: { code: '42703', message: 'column missing' },
    });

    const response = await post({ roomId: ROOM_A, content: 'x' });

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      ok: false,
      error: 'chat_schema_unavailable',
    });
  });

  it('limita tentativas falhas por sala+IP (429) e sucesso zera o contador', async () => {
    const limited = setup();
    let lastStatus = 0;
    for (let i = 0; i < 10; i++) {
      lastStatus = (
        await limited.post({ roomId: ROOM_A, content: 'x' }, 'token-errado')
      ).status;
    }
    expect(lastStatus).toBe(429);

    const blocked = await limited.post(
      { roomId: ROOM_A, content: 'x' },
      tokenA,
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBeTruthy();

    const fresh = setup();
    for (let i = 0; i < 5; i++) {
      await fresh.post({ roomId: ROOM_A, content: 'x' }, 'token-errado');
    }
    expect(
      (await fresh.post({ roomId: ROOM_A, content: 'ok' }, tokenA)).status,
    ).toBe(201);
    expect(
      (await fresh.post({ roomId: ROOM_A, content: 'x' }, 'token-errado'))
        .status,
    ).toBe(401);
  });

  it('nunca registra token, hash ou conteúdo em logs, nem devolve segredos na resposta', async () => {
    const { post, consoleSpy } = setup();

    const response = await post(
      { roomId: ROOM_A, content: 'conteudo-secreto-123' },
      'token-publico-errado',
    );
    const bodyText = await response.text();

    const logged = [
      ...consoleSpy.error.mock.calls,
      ...consoleSpy.log.mock.calls,
      ...consoleSpy.warn.mock.calls,
    ]
      .map((args) => JSON.stringify(args))
      .join('\n');
    expect(logged).not.toContain('token-publico-errado');
    expect(logged).not.toContain(sha256('token-publico-errado'));
    expect(logged).not.toContain('conteudo-secreto-123');
    expect(bodyText).not.toContain('token-publico-errado');
    expect(bodyText).not.toContain(sha256('token-publico-errado'));
  });
});
