/**
 * Edge Function `create-chat-room` — cria sala de chat para atendimento humano.
 *
 * Usa SUPABASE_SERVICE_ROLE_KEY para contornar RLS e permitir que visitantes
 * não autenticados criem salas no tenant público.
 *
 * Requer o schema completo de chat_rooms; não há inserção degradada.
 *
 * Regras:
 *  - valida o payload (visitorId obrigatório);
 *  - busca tenant_id pelo slug 'js-empregos';
 *  - cria a sala com status 'waiting' nas colunas apropriadas;
 *  - retorna roomId, tenantId e metadados da sala.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = [
  'https://jsempregos.com.br',
  'https://www.jsempregos.com.br',
  'http://localhost:3000',
  'http://localhost',
];

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowed = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
  };
}

function json(data: unknown, status: number, req: Request): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(req),
    },
  });
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405, req);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    console.error(
      '[create-chat-room] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured',
    );
    return json({ ok: false, error: 'server_misconfigured' }, 500, req);
  }

  try {
    const supabase = createClient(supabaseUrl, serviceKey);
    const body = await req.json();
    const visitorId =
      typeof body?.visitorId === 'string' ? body.visitorId : null;
    const subject =
      typeof body?.subject === 'string' ? body.subject : 'Atendimento humano';

    if (!visitorId) {
      return json({ ok: false, error: 'visitorId é obrigatório' }, 400, req);
    }

    // Busca o tenant_id para o slug 'js-empregos'
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .select('id')
      .eq('slug', 'js-empregos')
      .maybeSingle();

    if (tenantError || !tenant) {
      console.error('[create-chat-room] tenant not found', tenantError);
      return json({ ok: false, error: 'tenant_not_found' }, 500, req);
    }

    const tenantId = tenant.id;
    if (
      typeof tenantId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        tenantId,
      )
    ) {
      console.error('[create-chat-room] invalid tenant ID from lookup');
      return json({ ok: false, error: 'tenant_not_found' }, 503, req);
    }

    // A projeção confirma o contrato persistido na mesma operação.
    const { data: room, error: roomError } = await supabase
      .from('chat_rooms')
      .insert({
        tenant_id: tenantId,
        visitor_id: visitorId,
        subject: subject,
        status: 'waiting',
        area: 'central',
      })
      .select(
        'id, tenant_id, visitor_id, subject, status, area, assigned_to, created_at',
      )
      .single();

    if (roomError) {
      console.error('[create-chat-room] error creating room', roomError.code);
      const isMissingColumn =
        roomError.code === 'PGRST204' ||
        roomError.code === '42703' ||
        /\bcolumn\b.+\bdoes not exist\b|could not find .+ column .+ schema cache/i.test(
          roomError.message,
        );
      if (isMissingColumn) {
        return json({ ok: false, error: 'chat_schema_unavailable' }, 503, req);
      }
      return json({ ok: false, error: 'failed_to_create_room' }, 500, req);
    }

    if (
      !room ||
      typeof room.id !== 'string' ||
      !room.id ||
      typeof room.tenant_id !== 'string' ||
      !room.tenant_id.trim() ||
      room.tenant_id !== tenantId ||
      room.visitor_id !== visitorId ||
      typeof room.subject !== 'string' ||
      !['waiting', 'active', 'closed'].includes(room.status) ||
      !['central', 'rh', 'financeiro', 'comercial', 'suporte'].includes(
        room.area,
      ) ||
      (room.assigned_to !== null &&
        (typeof room.assigned_to !== 'string' || !room.assigned_to)) ||
      typeof room.created_at !== 'string' ||
      !room.created_at
    ) {
      console.error(
        '[create-chat-room] incomplete or inconsistent persisted room',
      );
      return json({ ok: false, error: 'chat_schema_unavailable' }, 503, req);
    }

    return json(
      {
        ok: true,
        room: {
          id: room.id,
          tenantId: room.tenant_id,
          visitorId: room.visitor_id,
          subject: room.subject,
          status: room.status,
          area: room.area,
          assignedTo: room.assigned_to,
          createdAt: room.created_at,
        },
      },
      200,
      req,
    );
  } catch {
    console.error('[create-chat-room] unexpected error');
    return json({ ok: false, error: 'failed_to_create_room' }, 500, req);
  }
});
