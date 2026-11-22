/**
 * Edge Function `people-invite` — provisionamento de acesso do colaborador.
 *
 * CONTEXTO
 * O RH cadastra a pessoa (pode não ter e-mail). O convite de acesso só existe
 * quando há e-mail válido. `auth.admin.inviteUserByEmail` exige service role e,
 * por isso, só pode ser chamado daqui — nunca do frontend.
 *
 * REGRAS OBRIGATÓRIAS (decisão do proprietário, 2026-11-14)
 *  1. Validar o JWT e identificar o operador autenticado.
 *  2. Validar permissão do operador naquele tenant via `user_has_permission`.
 *  3. Revalidar que pessoa e vínculo funcional pertencem ao tenant autorizado.
 *  4. Não criar segunda identidade em `people` se já existir.
 *  5. Não convidar pessoa sem e-mail (cadastro funcional continua válido).
 *  6. Não vincular automaticamente conta Auth preexistente por coincidência de e-mail.
 *  7. Idempotência, auditoria, limitação de frequência e resposta sem tokens.
 *  8. Nunca enviar service_role ao frontend.
 *
 * CONTRATO (contrato local; sem importar de `src/`, como as demais funções)
 *   POST { person_id: uuid, tenant_id: uuid, email?: string, redirect_to?: string }
 *   200 { ok: true, person_id, email, invited: true, duplicate: boolean }
 *   400 { error: 'invalid_request', message }
 *   401 { error: 'unauthorized', message }
 *   403 { error: 'forbidden', message }
 *   404 { error: 'not_found', message }
 *   409 { error: 'conflict', message }
 *   429 { error: 'rate_limited', message }
 *   500 { error: 'internal_error', message }
 *
 * NUNCA devolve: access_token, refresh_token, service_role, link de convite,
 * `email_otp` ou qualquer segredo.
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const ALLOWED_ORIGINS = [
  'https://jsempregos.com.br',
  'https://www.jsempregos.com.br',
  'http://localhost:3000',
  'http://localhost',
  'http://localhost:5173',
];

/** Janela mínima entre reenvios para o mesmo e-mail (limitação de frequência). */
const RESEND_COOLDOWN_MS = 60_000;

/** Validade do registro de convite em `people.metadata.invite`. */
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Permissão exigida do operador (código real de public.permissions). */
const REQUIRED_PERMISSION = { resource: 'people', action: 'create' };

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

function json(
  data: unknown,
  status: number,
  req: Request,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(req) },
  });
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface InviteBody {
  person_id?: unknown;
  tenant_id?: unknown;
  email?: unknown;
  redirect_to?: unknown;
}

interface InviteRecord {
  email: string;
  sent_at: string;
  expires_at: string;
  request_id: string;
}

function readInvite(metadata: unknown): InviteRecord | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const invite = (metadata as Record<string, unknown>).invite;
  if (!invite || typeof invite !== 'object') return null;
  const candidate = invite as Record<string, unknown>;
  if (typeof candidate.email !== 'string') return null;
  return {
    email: candidate.email.toLowerCase(),
    sent_at: typeof candidate.sent_at === 'string' ? candidate.sent_at : '',
    expires_at: typeof candidate.expires_at === 'string' ? candidate.expires_at : '',
    request_id:
      typeof candidate.request_id === 'string' ? candidate.request_id : '',
  };
}

function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!domain) return '***';
  const head = user.slice(0, 2);
  return `${head}${'*'.repeat(Math.max(user.length - 2, 1))}@${domain}`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return json(
      { error: 'invalid_request', message: 'Use POST.' },
      405,
      req,
    );
  }

  const startedAt = Date.now();
  const requestId = crypto.randomUUID();

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[people-invite] missing env', {
      hasUrl: Boolean(supabaseUrl),
      hasKey: Boolean(serviceRoleKey),
      requestId,
    });
    return json(
      {
        error: 'internal_error',
        message: 'Configuração do servidor de convite indisponível.',
      },
      500,
      req,
    );
  }

  // Cliente privilegiado: nunca sai do servidor (regra 8).
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // ---------------------------------------------------------------- regra 1
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : '';
  if (!token) {
    return json(
      { error: 'unauthorized', message: 'Token ausente.' },
      401,
      req,
    );
  }

  const { data: userData, error: userError } = await admin.auth.getUser(token);
  const operator = userData?.user;
  if (userError || !operator) {
    return json(
      { error: 'unauthorized', message: 'Sessão inválida ou expirada.' },
      401,
      req,
    );
  }

  let body: InviteBody;
  try {
    body = (await req.json()) as InviteBody;
  } catch {
    return json(
      { error: 'invalid_request', message: 'JSON inválido.' },
      400,
      req,
    );
  }

  const personId = typeof body.person_id === 'string' ? body.person_id : '';
  const tenantId = typeof body.tenant_id === 'string' ? body.tenant_id : '';

  if (!UUID_RE.test(personId) || !UUID_RE.test(tenantId)) {
    return json(
      {
        error: 'invalid_request',
        message: 'person_id e tenant_id são obrigatórios e devem ser UUID.',
      },
      400,
      req,
    );
  }

  // ---------------------------------------------------------------- regra 2
  const { data: allowed, error: permissionError } = await admin.rpc(
    'user_has_permission',
    {
      p_auth_user_id: operator.id,
      p_resource: REQUIRED_PERMISSION.resource,
      p_action: REQUIRED_PERMISSION.action,
      p_tenant_id: tenantId,
    },
  );

  if (permissionError) {
    console.error('[people-invite] permission check failed', {
      requestId,
      message: permissionError.message,
    });
    return json(
      {
        error: 'internal_error',
        message: 'Não foi possível validar a permissão do operador.',
      },
      500,
      req,
    );
  }

  if (allowed !== true) {
    return json(
      {
        error: 'forbidden',
        message:
          'Operador sem permissão para convidar pessoas neste tenant.',
      },
      403,
      req,
    );
  }

  // Pessoa e vínculo funcional (regra 3 e 4)
  const { data: person, error: personError } = await admin
    .from('people')
    .select('id, full_name, email, status, auth_user_id, metadata')
    .eq('id', personId)
    .maybeSingle();

  if (personError) {
    console.error('[people-invite] people lookup failed', {
      requestId,
      message: personError.message,
    });
    return json(
      {
        error: 'internal_error',
        message: 'Falha ao consultar a pessoa.',
      },
      500,
      req,
    );
  }

  if (!person) {
    return json(
      { error: 'not_found', message: 'Pessoa não encontrada.' },
      404,
      req,
    );
  }

  if (person.auth_user_id) {
    return json(
      {
        error: 'conflict',
        message: 'Esta pessoa já possui acesso vinculado.',
      },
      409,
      req,
    );
  }

  const { data: employment, error: employmentError } = await admin
    .from('employees')
    .select('id, tenant_id, person_id, status')
    .eq('person_id', personId)
    .eq('tenant_id', tenantId)
    .maybeSingle();

  if (employmentError) {
    console.error('[people-invite] employees lookup failed', {
      requestId,
      message: employmentError.message,
    });
    return json(
      {
        error: 'internal_error',
        message: 'Falha ao consultar o vínculo funcional.',
      },
      500,
      req,
    );
  }

  if (!employment) {
    return json(
      {
        error: 'forbidden',
        message:
          'A pessoa não possui vínculo funcional neste tenant.',
      },
      403,
      req,
    );
  }

  // ---------------------------------------------------------------- regra 5
  const emailFromBody =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const email = emailFromBody || (typeof person.email === 'string'
    ? person.email.trim().toLowerCase()
    : '');

  if (!email) {
    return json(
      {
        error: 'invalid_request',
        message:
          'Convite exige e-mail válido. Cadastre o e-mail da pessoa antes de convidar.',
      },
      400,
      req,
    );
  }

  if (!EMAIL_RE.test(email)) {
    return json(
      { error: 'invalid_request', message: 'E-mail inválido.' },
      400,
      req,
    );
  }

  // ------------------------------------------------- regra 7 (idempotência)
  const existingInvite = readInvite(person.metadata);
  const now = Date.now();

  if (existingInvite) {
    const expiresAt = Date.parse(existingInvite.expires_at);
    const sentAt = Date.parse(existingInvite.sent_at);

    if (existingInvite.email === email && Number.isFinite(expiresAt) && expiresAt > now) {
      const withinCooldown =
        Number.isFinite(sentAt) && now - sentAt < RESEND_COOLDOWN_MS;
      if (withinCooldown) {
        return json(
          {
            error: 'rate_limited',
            message:
              'Um convite foi enviado recentemente para este e-mail. Aguarde antes de reenviar.',
          },
          429,
          req,
        );
      }
    } else if (existingInvite.email === email) {
      // Convite expirado: reenvio permitido (nunca tratar como duplicado).
      console.info('[people-invite] resend after expiry', {
        requestId,
        personId,
      });
    }
  }

  // Destino após o primeiro acesso. A rota existe em src/App.tsx
  // (`/primeiro-acesso/senha`); só aceitamos https para não virar open redirect.
  const DEFAULT_REDIRECT = 'https://jsempregos.com.br/primeiro-acesso/senha';
  const redirectTo =
    typeof body.redirect_to === 'string' && body.redirect_to.startsWith('https://')
      ? body.redirect_to
      : DEFAULT_REDIRECT;

  // ---------------------------------------------------------------- regra 6
  const { data: invited, error: inviteError } = await admin.auth.admin
    .inviteUserByEmail(email, {
      redirectTo,
      data: {
        person_id: personId,
        tenant_id: tenantId,
        origin: 'people-invite',
        request_id: requestId,
      },
    });

  if (inviteError || !invited?.user) {
    console.error('[people-invite] invite failed', {
      requestId,
      message: inviteError?.message ?? 'sem usuário retornado',
      status: inviteError?.status ?? null,
    });
    return json(
      {
        error: 'internal_error',
        message: 'Não foi possível enviar o convite.',
      },
      500,
      req,
    );
  }

  // Regra 6: se a conta Auth já existia, o Supabase devolve o usuário antigo.
  // Nesse caso NÃO vinculamos por coincidência de e-mail.
  const createdAt = invited.user.created_at
    ? Date.parse(invited.user.created_at)
    : NaN;
  const preexisting =
    Number.isFinite(createdAt) && createdAt < startedAt - 5_000;

  if (preexisting) {
    console.warn('[people-invite] existing auth account, refusing auto-link', {
      requestId,
      personId,
      email: maskEmail(email),
    });
    return json(
      {
        error: 'conflict',
        message:
          'Já existe uma conta com este e-mail. Vincule-a explicitamente pelo Supabase antes de convidar.',
      },
      409,
      req,
    );
  }

  // ------------------------------------------------------- vínculo e auditoria
  const sentAtIso = new Date().toISOString();
  const expiresAtIso = new Date(now + INVITE_TTL_MS).toISOString();

  const nextMetadata = {
    ...(person.metadata && typeof person.metadata === 'object'
      ? person.metadata
      : {}),
    invite: {
      email,
      sent_at: sentAtIso,
      expires_at: expiresAtIso,
      request_id: requestId,
      invited_by: operator.id,
      tenant_id: tenantId,
    },
  };

  const { error: linkError } = await admin
    .from('people')
    .update({
      auth_user_id: invited.user.id,
      status: 'invited',
      metadata: nextMetadata,
    })
    .eq('id', personId)
    .is('auth_user_id', null);

  if (linkError) {
    console.error('[people-invite] link failed', {
      requestId,
      message: linkError.message,
    });
    return json(
      {
        error: 'internal_error',
        message:
          'Convite enviado, mas não foi possível vincular o acesso à pessoa.',
      },
      500,
      req,
    );
  }

  // Auditoria sem PII sensível: e-mail mascarado, sem token e sem link.
  const { error: auditError } = await admin.from('audit_logs').insert({
    actor_person_id: null,
    tenant_id: tenantId,
    scope: 'tenant',
    action: 'people.invite',
    entity_type: 'people',
    entity_id: personId,
    after_data: {
      request_id: requestId,
      email: maskEmail(email),
      invited_auth_user_id: invited.user.id,
      employment_id: employment.id,
      operator_auth_user_id: operator.id,
    },
  });

  if (auditError) {
    // Auditoria é obrigatória: falha dela invalida a operação reportada.
    console.error('[people-invite] audit insert failed', {
      requestId,
      message: auditError.message,
    });
    return json(
      {
        error: 'internal_error',
        message: 'Convite enviado, mas a auditoria falhou.',
      },
      500,
      req,
    );
  }

  return json(
    {
      ok: true,
      person_id: personId,
      email: maskEmail(email),
      invited: true,
      duplicate: false,
    },
    200,
    req,
  );
});