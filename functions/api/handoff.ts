import {
  createSupabaseIdempotencyStore,
  deliverHandoff,
  isValidHandoffPayload,
  stampHandoffPayload,
} from '../../src/lib/handoff-contract';

interface HandoffEnv {
  N8N_WEBHOOK_URL: string;
  N8N_WEBHOOK_SECRET?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

interface SupabaseRpcClient {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
}

/**
 * Cliente mínimo para as RPCs de idempotência.
 *
 * Usa a chave de serviço exclusivamente no servidor (nunca no bundle do
 * navegador). Quando as variáveis não existem, o handoff continua funcionando
 * sem deduplicação — a indisponibilidade do store não derruba o formulário.
 */
function createServerSupabase(env: HandoffEnv): SupabaseRpcClient | null {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return {
    async rpc(fn, args) {
      const response = await fetch(`${url}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify(args),
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string | { message?: string } }
        | null;
      if (!response.ok) {
        const raw = payload?.error;
        const message =
          typeof raw === 'string'
            ? raw
            : (raw?.message ?? `rpc ${fn} respondeu ${response.status}`);
        return { data: null, error: { message } };
      }
      return { data: payload, error: null };
    },
  };
}

/**
 * Handoff canônico (Pages Function) → n8n.
 *
 * Segue o contrato em `src/lib/handoff-contract.ts`:
 *  - valida o payload (objeto não vazio);
 *  - carimba `sentAt`/`source` no servidor (nunca confia no cliente);
 *  - preserva a `idempotencyKey` enviada pelo cliente;
 *  - deduplica por `idempotencyKey` (não reenvia ao n8n um envio já entregue
 *    ou em andamento), evitando execução duplicada do workflow;
 *  - autentica o webhook com `N8N_WEBHOOK_SECRET` quando configurado;
 *  - aplica timeout e retenta apenas 5xx/erro de rede.
 */
export const onRequestPost = async (req: Request, env: HandoffEnv) => {
  const n8nWebhook = env.N8N_WEBHOOK_URL;
  if (!n8nWebhook) {
    console.error('[handoff] N8N_WEBHOOK_URL not configured');
    return new Response(
      JSON.stringify({ ok: false, code: 'server_misconfigured', error: 'N8N webhook not configured' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const raw = (await req.json().catch(() => null)) as unknown;
  if (!isValidHandoffPayload(raw)) {
    return new Response(
      JSON.stringify({ ok: false, code: 'invalid_payload', error: 'Payload inválido' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const body = stampHandoffPayload(raw, 'website');
  const store = createSupabaseIdempotencyStore(createServerSupabase(env));

  if (!store) {
    console.warn(
      '[handoff] store de idempotência indisponível (SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY ausentes); envio sem deduplicação',
    );
  }

  const result = await deliverHandoff({
    webhookUrl: n8nWebhook,
    body,
    secret: env.N8N_WEBHOOK_SECRET,
    source: 'website',
    store,
  });

  return new Response(JSON.stringify({ ok: result.ok, code: result.code, error: result.message }), {
    status: result.ok ? 200 : 502,
    headers: { 'Content-Type': 'application/json' },
  });
};