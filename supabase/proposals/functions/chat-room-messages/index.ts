/**
 * PROPOSTA — NÃO DEPLOYAR sem o gate completo do design
 * (supabase/proposals/20261212000001_chat_visitor_binding_design.md).
 *
 * Edge Function `chat-room-messages` — leitura/escrita do VISITANTE anônimo
 * no atendimento humano, mediada pelo backend.
 *
 * Por que mediada: o visitante não tem sessão Supabase; RLS sozinha não
 * vincula um anônimo à sala. Aqui, a posse é provada por um token por sala:
 * na criação, `create-chat-room` gera o token com CSPRNG (256 bits:
 * crypto.getRandomValues / randomBytes — nunca Math.random), grava só o
 * SHA-256 em `chat_rooms.visitor_token_hash` com
 * `visitor_token_expires_at`, e o devolve uma vez ao criador. O cliente o
 * envia no header `x-chat-visitor-token` (nunca em query string, URL, log,
 * telemetria ou mensagem de erro).
 *
 * Regras:
 *  - usa SUPABASE_SERVICE_ROLE_KEY somente DEPOIS de validar o token;
 *  - o SHA-256 do token apresentado é SEMPRE calculado e comparado em
 *    tempo constante (contra o hash armazenado ou um dummy de mesmo
 *    tamanho) — sala inexistente, hash ausente/revogado, token expirado,
 *    expiração ausente/inválida (fail-closed) e token errado retornam o
 *    mesmo 401 (sem oráculo de existência/estado);
 *  - contrato canônico (auditoria 2026-12-12): chat_messages não tem
 *    `tenant_id` nem `role` — a autoria é `sender_type`/`sender_person_id`,
 *    fixados no servidor ('user'/NULL neste canal); campos equivalentes
 *    enviados pelo cliente são ignorados;
 *  - sala encerrada não aceita escrita (409 room_closed); leitura do
 *    histórico segue permitida até a expiração do token. ATENÇÃO: o valor
 *    literal de encerramento no vocabulário real de `status` ainda é P2
 *    (capturar antes do deploy; o check abaixo usa 'closed' como hipótese
 *    documentada, não como fato confirmado);
 *  - falhas de token são contadas por sala+IP (limite best-effort por
 *    isolate: 10/60s → 429); a defesa primária contra adivinhação é a
 *    entropia de 256 bits, não o contador;
 *  - erro de lookup por schema incompleto (ex.: colunas do token ausentes)
 *    responde 503 chat_schema_unavailable, mesmo contrato da criação;
 *  - conteúdo: string não vazia após trim, máx. 4000 caracteres;
 *  - nenhum log imprime token, hash ou conteúdo da mensagem.
 *
 * O caminho do OPERADOR não passa por aqui: continua PostgREST + RLS
 * (sender_type='agent' com a pessoa da sessão membro+participante),
 * conforme a proposta de autoria canônica.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = [
  'https://jsempregos.com.br',
  'https://www.jsempregos.com.br',
  'http://localhost:3000',
  'http://localhost',
];

const MAX_CONTENT_LENGTH = 4000;
const MAX_FAILED_ATTEMPTS = 10;
const ATTEMPT_WINDOW_MS = 60_000;
// Hash dummy de mesmo formato (64 hex) para o compare sempre executar.
const DUMMY_HASH = '0'.repeat(64);

// Best-effort por isolate: reduz rajadas de adivinhação; não substitui
// rate limit de plataforma (ver design §2.1 — proteção contra abuso).
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowed = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-chat-visitor-token',
    'Access-Control-Max-Age': '86400',
  };
}

function json(
  data: unknown,
  status: number,
  req: Request,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(req),
      ...extraHeaders,
    },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Comparação em tempo constante para hex digests (comprimentos podem diferir). */
function constantTimeEqualHex(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

function attemptKey(req: Request, roomId: string): string {
  const forwarded = req.headers.get('x-forwarded-for') ?? '';
  const ip = forwarded.split(',')[0]?.trim() || 'unknown';
  return `${roomId}|${ip}`;
}

function tooManyAttempts(req: Request, key: string): Response | null {
  const entry = failedAttempts.get(key);
  if (!entry || entry.resetAt <= Date.now()) return null;
  if (entry.count < MAX_FAILED_ATTEMPTS) return null;
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((entry.resetAt - Date.now()) / 1000),
  );
  return json({ ok: false, error: 'too_many_attempts' }, 429, req, {
    'Retry-After': String(retryAfterSeconds),
  });
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    failedAttempts.set(key, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS });
    return;
  }
  entry.count += 1;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405, req);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    console.error(
      '[chat-room-messages] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured',
    );
    return json({ ok: false, error: 'server_misconfigured' }, 500, req);
  }

  const visitorToken = req.headers.get('x-chat-visitor-token') ?? '';
  const url = new URL(req.url);
  const body =
    req.method === 'POST' ? await req.json().catch(() => null) : null;
  const roomId =
    typeof body?.roomId === 'string'
      ? body.roomId
      : (url.searchParams.get('roomId') ?? '');

  if (!roomId || !visitorToken) {
    return json({ ok: false, error: 'invalid_visitor_token' }, 401, req);
  }

  const key = attemptKey(req, roomId);
  const limited = tooManyAttempts(req, key);
  if (limited) return limited;

  try {
    const supabase = createClient(supabaseUrl, serviceKey);

    // Lookup da sala pelo id; posse provada pelo hash do token.
    const { data: room, error: roomError } = await supabase
      .from('chat_rooms')
      .select('id, status, visitor_token_hash, visitor_token_expires_at')
      .eq('id', roomId)
      .maybeSingle();

    if (roomError) {
      // Colunas do token ou schema incompleto: mesmo contrato da criação.
      return json({ ok: false, error: 'chat_schema_unavailable' }, 503, req);
    }

    // O compare SEMPRE executa (contra hash real ou dummy), e expiração
    // entra no mesmo resultado booleano — nenhuma ramificação revela qual
    // condição falhou.
    const presentedHash = await sha256Hex(visitorToken);
    const storedHash =
      typeof room?.visitor_token_hash === 'string'
        ? room.visitor_token_hash
        : '';
    const hashMatches = constantTimeEqualHex(
      presentedHash,
      storedHash || DUMMY_HASH,
    );
    const expiresAtRaw = room?.visitor_token_expires_at;
    // Fail-closed: expiração ausente/inválida/vencida nega como token errado.
    const expiresAtMs =
      typeof expiresAtRaw === 'string'
        ? new Date(expiresAtRaw).getTime()
        : Number.NaN;
    const expired = !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now();
    const tokenValid =
      Boolean(room) && Boolean(storedHash) && hashMatches && !expired;

    if (!tokenValid) {
      recordFailedAttempt(key);
      const nowLimited = tooManyAttempts(req, key);
      if (nowLimited) return nowLimited;
      return json({ ok: false, error: 'invalid_visitor_token' }, 401, req);
    }
    failedAttempts.delete(key);

    if (req.method === 'GET') {
      const { data: messages, error: messagesError } = await supabase
        .from('chat_messages')
        .select(
          'id, room_id, sender_type, sender_person_id, content, metadata, created_at',
        )
        .eq('room_id', room.id)
        .order('created_at', { ascending: true });

      if (messagesError) {
        return json({ ok: false, error: 'chat_schema_unavailable' }, 503, req);
      }

      return json(
        {
          ok: true,
          room: { id: room.id, status: room.status },
          messages: messages ?? [],
        },
        200,
        req,
      );
    }

    // POST — escrita do visitante. Autoria canônica fixada no servidor.
    const content =
      typeof body?.content === 'string' ? body.content.trim() : '';
    if (!content || content.length > MAX_CONTENT_LENGTH) {
      return json({ ok: false, error: 'invalid_content' }, 400, req);
    }

    if (room.status === 'closed') {
      return json({ ok: false, error: 'room_closed' }, 409, req);
    }

    const { data: inserted, error: insertError } = await supabase
      .from('chat_messages')
      .insert({
        room_id: room.id,
        sender_type: 'user',
        sender_person_id: null,
        content,
        metadata: {},
      })
      .select(
        'id, room_id, sender_type, sender_person_id, content, metadata, created_at',
      )
      .single();

    if (insertError) {
      return json({ ok: false, error: 'chat_schema_unavailable' }, 503, req);
    }

    return json({ ok: true, message: inserted }, 201, req);
  } catch (error) {
    // Nunca registrar token, hash ou conteúdo — apenas a classe do erro.
    console.error(
      '[chat-room-messages] unexpected error',
      error instanceof Error ? error.name : 'unknown',
    );
    return json({ ok: false, error: 'server_error' }, 500, req);
  }
});
