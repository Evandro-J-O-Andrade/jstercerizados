/**
 * Edge Function `handoff` — caminho canônico de handoff para o n8n.
 *
 * ATENÇÃO: Edge Functions são implantadas isoladamente; por isso o contrato é
 * reimplementado aqui (sem importar de `src/`). Mantenha-o alinhado a
 * `src/lib/handoff-contract.ts`.
 *
 * Regras:
 *  - valida o payload (objeto não vazio);
 *  - carimba `sentAt`/`source` no servidor;
 *  - preserva `idempotencyKey` do cliente;
 *  - autentica com `x-n8n-secret` quando `N8N_WEBHOOK_SECRET` existe;
 *  - retenta apenas 5xx/erro de rede.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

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
    headers: { 'Content-Type': 'application/json', ...corsHeaders(req) },
  });
}

function isValidPayload(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.keys(value as Record<string, unknown>).length > 0;
}

function idempotencyKey(): string {
  return globalThis.crypto.randomUUID();
}

type ClaimStatus = 'claimed' | 'duplicate' | 'in_flight' | 'stale';

interface IdempotencyStore {
  claim(input: {
    key: string;
    source: string;
    requestHash: string | null;
  }): Promise<ClaimStatus>;
  complete(input: {
    key: string;
    delivered: boolean;
    error: string | null;
  }): Promise<void>;
}

/**
 * Store de idempotência via RPCs `claim_handoff_idempotency` e
 * `complete_handoff_idempotency` (migration 20261113000001_handoff_idempotency).
 * Se as variáveis de serviço não existirem, retorna null e o envio acontece sem
 * deduplicação (o formulário público não pode parar por causa do store).
 */
function createIdempotencyStore(): IdempotencyStore | null {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return null;

  const callRpc = async (fn: string, args: Record<string, unknown>) => {
    const response = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(args),
    });
    if (!response.ok) {
      throw new Error(`rpc ${fn} respondeu ${response.status}`);
    }
    return await response.json().catch(() => null);
  };

  return {
    async claim({ key: idemKey, source, requestHash }) {
      const data = await callRpc('claim_handoff_idempotency', {
        p_key: idemKey,
        p_source: source,
        p_request_hash: requestHash,
      });
      const rows = Array.isArray(data) ? data : data ? [data] : [];
      const status = (rows[0] as { claim_status?: string } | undefined)
        ?.claim_status;
      if (status === 'duplicate' || status === 'in_flight' || status === 'stale') {
        return status;
      }
      return 'claimed';
    },
    async complete({ key: idemKey, delivered, error }) {
      await callRpc('complete_handoff_idempotency', {
        p_key: idemKey,
        p_delivered: delivered,
        p_error: error,
      });
    },
  };
}

/** Hash curto de diagnóstico (FNV-1a). Não decide deduplicação. */
function hashPayload(payload: Record<string, unknown>): string {
  const normalized = JSON.stringify(payload, Object.keys(payload).sort());
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

async function postToN8n(
  webhookUrl: string,
  body: Record<string, unknown>,
  secret: string | undefined,
  retries = 2,
  timeoutMs = 10_000,
): Promise<{ ok: boolean; message?: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (secret) headers['x-n8n-secret'] = secret;
  // Permite deduplicação no próprio n8n quando o workflow estiver preparado.
  if (typeof body.idempotencyKey === 'string' && body.idempotencyKey) {
    headers['x-idempotency-key'] = body.idempotencyKey;
  }

  let lastError = 'Falha desconhecida ao chamar o n8n';

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = timeoutMs > 0 ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined,
      });
      if (response.ok) return { ok: true };
      if (response.status >= 400 && response.status < 500) {
        return { ok: false, message: `n8n respondeu ${response.status}` };
      }
      lastError = `n8n respondeu ${response.status}`;
    } catch (error) {
      lastError = controller?.signal.aborted
        ? `Timeout de ${timeoutMs}ms ao chamar o n8n`
        : error instanceof Error
          ? error.message
          : 'Erro de rede';
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
    if (attempt < retries) {
      await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
    }
  }

  return { ok: false, message: lastError };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return json({ ok: false, code: 'invalid_payload', error: 'Method not allowed' }, 405, req);
  }

  const webhookUrl = Deno.env.get('N8N_WEBHOOK_URL');
  if (!webhookUrl) {
    console.error('[handoff] N8N_WEBHOOK_URL not configured');
    return json({ ok: false, code: 'server_misconfigured', error: 'server_misconfigured' }, 500, req);
  }

  const raw = (await req.json().catch(() => null)) as unknown;
  if (!isValidPayload(raw)) {
    return json({ ok: false, code: 'invalid_payload', error: 'Payload inválido' }, 400, req);
  }

  const body = {
    ...raw,
    idempotencyKey:
      typeof raw.idempotencyKey === 'string' && raw.idempotencyKey
        ? raw.idempotencyKey
        : idempotencyKey(),
    sentAt: new Date().toISOString(),
    source: 'website',
  };

  const idemKey = body.idempotencyKey as string;
  const store = createIdempotencyStore();

  if (!store) {
    console.warn(
      '[handoff] store de idempotência indisponível (SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY ausentes); envio sem deduplicação',
    );
  }

  // Deduplicação: um envio já entregue ou em curso não é reenviado ao n8n.
  if (store) {
    let claim: ClaimStatus = 'claimed';
    try {
      claim = await store.claim({
        key: idemKey,
        source: 'website',
        requestHash: hashPayload(body),
      });
    } catch (error) {
      console.warn(
        '[handoff] falha ao reivindicar idempotência; seguindo sem deduplicação',
        error instanceof Error ? error.message : error,
      );
    }

    if (claim === 'duplicate') {
      return json({ ok: true, code: 'duplicate', deduplicated: true }, 200, req);
    }
    if (claim === 'in_flight') {
      return json(
        { ok: false, code: 'upstream_error', error: 'Handoff em processamento' },
        502,
        req,
      );
    }
  }

  const result = await postToN8n(
    webhookUrl,
    body,
    Deno.env.get('N8N_WEBHOOK_SECRET'),
  );

  if (store) {
    try {
      await store.complete({
        key: idemKey,
        delivered: result.ok,
        error: result.message ?? null,
      });
    } catch (error) {
      console.warn(
        '[handoff] falha ao registrar resultado da idempotência',
        error instanceof Error ? error.message : error,
      );
    }
  }

  return json(
    { ok: result.ok, code: result.ok ? 'ok' : 'upstream_error', error: result.message },
    result.ok ? 200 : 502,
    req,
  );
});