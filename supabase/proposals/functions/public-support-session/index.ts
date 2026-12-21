/**
 * Sessão pública de suporte — proposta local, não publicada.
 *
 * O visitante recebe o token uma única vez. Apenas o hash é persistido em
 * chat_rooms; leitura e escrita posteriores devem passar por
 * chat-room-messages, após a migration das colunas de posse.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = [
  'https://jsempregos.com.br',
  'https://www.jsempregos.com.br',
  'http://localhost:3000',
];
const SUBJECT_MAX_LENGTH = 160;

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin)
      ? origin
      : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
  };
}

function json(data: unknown, status: number, req: Request): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(req) },
  });
}

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
}

function protocol(): string {
  return `JSE-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${randomToken().slice(0, 8).toUpperCase()}`;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

serve(async (req) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== 'POST')
    return json({ ok: false, error: 'method_not_allowed' }, 405, req);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey)
    return json({ ok: false, error: 'server_misconfigured' }, 500, req);

  try {
    const body = await req.json().catch(() => ({}));
    const subject =
      typeof body?.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, SUBJECT_MAX_LENGTH)
        : 'Atendimento público';
    const name =
      typeof body?.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 160)
        : null;
    const email =
      typeof body?.email === 'string' && body.email.trim()
        ? body.email.trim().slice(0, 320)
        : null;
    const token = randomToken();
    const tokenHash = await sha256Hex(token);
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const publicProtocol = protocol();
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .select('id')
      .eq('slug', 'js-empregos')
      .maybeSingle();
    if (tenantError || !tenant?.id)
      return json({ ok: false, error: 'tenant_not_found' }, 503, req);

    const { data: room, error: roomError } = await supabase
      .from('chat_rooms')
      .insert({
        tenant_id: tenant.id,
        type: 'human',
        title: subject,
        status: 'open',
        visitor_token_hash: tokenHash,
        visitor_token_expires_at: expiresAt,
        visitor_name: name,
        visitor_email: email,
        public_protocol: publicProtocol,
      })
      .select(
        'id,tenant_id,type,title,status,created_at,updated_at,visitor_token_expires_at',
      )
      .single();

    if (roomError || !room) {
      const missingSchema =
        roomError?.code === 'PGRST204' ||
        roomError?.code === '42703' ||
        /column|schema cache/i.test(roomError?.message ?? '');
      return json(
        {
          ok: false,
          error: missingSchema
            ? 'chat_schema_unavailable'
            : 'failed_to_create_session',
        },
        missingSchema ? 503 : 500,
        req,
      );
    }

    return json(
      {
        ok: true,
        room: {
          id: room.id,
          tenantId: room.tenant_id,
          type: room.type,
          title: room.title,
          status: room.status,
          createdAt: room.created_at,
          updatedAt: room.updated_at,
        },
        visitorToken: token,
        visitorTokenExpiresAt: room.visitor_token_expires_at,
        protocol: publicProtocol,
      },
      200,
      req,
    );
  } catch {
    return json({ ok: false, error: 'failed_to_create_session' }, 500, req);
  }
});
