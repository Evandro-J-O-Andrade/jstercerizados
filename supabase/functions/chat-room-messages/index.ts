/** Public visitor chat transport. Deployment is gated until F5 E2E approval. */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ORIGINS = [
  'https://jsempregos.com.br',
  'https://www.jsempregos.com.br',
  'http://localhost:3000',
];
const MAX_CONTENT = 4000;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function headers(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin)
      ? origin
      : ORIGINS[0],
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
  extra: Record<string, string> = {},
) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers(req), ...extra },
  });
}

async function hash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

function equalHex(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index += 1)
    diff |= (a.charCodeAt(index) || 0) ^ (b.charCodeAt(index) || 0);
  return diff === 0;
}

function rateLimited(key: string): Response | null {
  const current = failedAttempts.get(key);
  if (!current || current.resetAt <= Date.now()) return null;
  if (current.count < 10) return null;
  return new Response(
    JSON.stringify({ ok: false, error: 'too_many_attempts' }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(
          Math.max(1, Math.ceil((current.resetAt - Date.now()) / 1000)),
        ),
      },
    },
  );
}

serve(async (req) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: headers(req) });
  if (req.method !== 'GET' && req.method !== 'POST')
    return json({ ok: false, error: 'method_not_allowed' }, 405, req);
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey)
    return json({ ok: false, error: 'server_misconfigured' }, 500, req);

  const visitorToken = req.headers.get('x-chat-visitor-token') ?? '';
  const url = new URL(req.url);
  const body =
    req.method === 'POST' ? await req.json().catch(() => null) : null;
  const roomId =
    typeof body?.roomId === 'string'
      ? body.roomId
      : (url.searchParams.get('roomId') ?? '');
  if (!roomId || !visitorToken)
    return json({ ok: false, error: 'invalid_visitor_token' }, 401, req);

  const key = `${roomId}|${(req.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim()}`;
  const limited = rateLimited(key);
  if (limited) return limited;

  try {
    const supabase = createClient(supabaseUrl, serviceKey);
    const { data: room, error: roomError } = await supabase
      .from('chat_rooms')
      .select('id,status,visitor_token_hash,visitor_token_expires_at')
      .eq('id', roomId)
      .maybeSingle();
    if (roomError)
      return json({ ok: false, error: 'chat_schema_unavailable' }, 503, req);
    const presented = await hash(visitorToken);
    const stored =
      typeof room?.visitor_token_hash === 'string'
        ? room.visitor_token_hash
        : '';
    const expires =
      typeof room?.visitor_token_expires_at === 'string'
        ? new Date(room.visitor_token_expires_at).getTime()
        : Number.NaN;
    const valid =
      Boolean(room) &&
      Boolean(stored) &&
      equalHex(presented, stored || '0'.repeat(64)) &&
      Number.isFinite(expires) &&
      expires > Date.now();
    if (!valid) {
      const current = failedAttempts.get(key);
      failedAttempts.set(key, {
        count: current && current.resetAt > Date.now() ? current.count + 1 : 1,
        resetAt:
          current && current.resetAt > Date.now()
            ? current.resetAt
            : Date.now() + 60_000,
      });
      return json({ ok: false, error: 'invalid_visitor_token' }, 401, req);
    }
    failedAttempts.delete(key);

    if (req.method === 'GET') {
      const { data: messages, error } = await supabase
        .from('chat_messages')
        .select(
          'id,room_id,sender_type,sender_person_id,content,metadata,created_at',
        )
        .eq('room_id', room.id)
        .order('created_at', { ascending: true });
      if (error)
        return json({ ok: false, error: 'chat_schema_unavailable' }, 503, req);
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

    const content =
      typeof body?.content === 'string' ? body.content.trim() : '';
    if (!content || content.length > MAX_CONTENT)
      return json({ ok: false, error: 'invalid_content' }, 400, req);
    if (room.status === 'closed')
      return json({ ok: false, error: 'room_closed' }, 409, req);
    const { data: message, error } = await supabase
      .from('chat_messages')
      .insert({
        room_id: room.id,
        sender_type: 'user',
        sender_person_id: null,
        content,
        metadata: {},
      })
      .select(
        'id,room_id,sender_type,sender_person_id,content,metadata,created_at',
      )
      .single();
    if (error)
      return json({ ok: false, error: 'chat_schema_unavailable' }, 503, req);
    return json({ ok: true, message }, 201, req);
  } catch (error) {
    console.error(
      '[chat-room-messages] unexpected error',
      error instanceof Error ? error.name : 'unknown',
    );
    return json({ ok: false, error: 'server_error' }, 500, req);
  }
});
