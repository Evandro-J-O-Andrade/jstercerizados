/**
 * Contrato canônico de handoff para automação (n8n).
 *
 * Objetivo: eliminar divergências entre os quatro pontos que hoje implementam
 * handoff (cliente, Pages Function, Edge Function e servidor de dev) sem
 * criar um quinto caminho.
 *
 * REGRAS:
 *  - O cliente envia SOMENTE o payload de negócio + `idempotencyKey`.
 *    `sentAt`, `source` e o carimbo de servidor são aplicados no servidor.
 *  - `idempotencyKey` é gerado no cliente para permitir deduplicação no n8n.
 *  - O segredo do webhook (N8N_WEBHOOK_SECRET) nunca trafega pelo cliente.
 */

/** Origem do handoff, sempre carimbada pelo servidor. */
export type HandoffSource = 'website' | 'website-dev';

/** Campos que o cliente NÃO deve enviar (carimbados no servidor). */
const SERVER_STAMPED_FIELDS = ['sentAt', 'source'] as const;

/** Resultado normalizado de um handoff. */
export interface HandoffResult {
  ok: boolean;
  /** Código estável para observabilidade/telemetria. */
  code?: 'ok' | 'invalid_payload' | 'unauthorized' | 'upstream_error' | 'server_misconfigured' | 'duplicate';
  message?: string;
  /** True quando a entrega foi deduplicada (não reenviada ao n8n). */
  deduplicated?: boolean;
}

/** Estado da reivindicação de idempotência no servidor. */
export type HandoffClaimStatus = 'claimed' | 'duplicate' | 'in_flight' | 'stale';

/**
 * Store de idempotência do handoff.
 *
 * A deduplicação é obrigatória porque o POST ao n8n pode ser processado com
 * sucesso e ainda assim a resposta se perder (timeout, queda de rede). Sem
 * store, a retentativa ou o fallback do cliente executam o workflow duas
 * vezes, duplicando leads, e-mails e operações.
 */
export interface HandoffIdempotencyStore {
  claim(input: {
    key: string;
    source: HandoffSource;
    requestHash?: string | null;
  }): Promise<HandoffClaimStatus>;
  complete(input: {
    key: string;
    delivered: boolean;
    error?: string | null;
  }): Promise<void>;
}

/**
 * Hash determinístico e curto do payload normalizado (FNV-1a 32 bits).
 * Serve apenas para diagnóstico: não é usado para autorização nem para
 * decidir deduplicação (a chave de idempotência é a autoridade).
 */
export function hashHandoffPayload(payload: Record<string, unknown>): string {
  const normalized = JSON.stringify(payload, Object.keys(payload).sort());
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/** Gera uma chave de idempotência (UUID v4 quando disponível). */
export function createIdempotencyKey(): string {
  const cryptoRef = globalThis.crypto;
  if (cryptoRef && typeof cryptoRef.randomUUID === 'function') {
    return cryptoRef.randomUUID();
  }
  // Fallback determinístico o suficiente para deduplicação local.
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Monta o envelope enviado ao servidor.
 * Remove campos carimbados pelo servidor para evitar duplicidade.
 */
export function buildHandoffEnvelope(
  payload: Record<string, unknown>,
  idempotencyKey: string = createIdempotencyKey(),
): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if ((SERVER_STAMPED_FIELDS as readonly string[]).includes(key)) continue;
    clean[key] = value;
  }
  return { ...clean, idempotencyKey };
}

/**
 * Valida o payload recebido pelo servidor.
 * Rejeita null, arrays e primitivos; exige objeto não vazio.
 */
export function isValidHandoffPayload(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.keys(value as Record<string, unknown>).length > 0;
}

/**
 * Aplica o carimbo do servidor (sentAt/source) e preserva a idempotencyKey
 * enviada pelo cliente. Se ausente, gera uma nova.
 */
export function stampHandoffPayload(
  payload: Record<string, unknown>,
  source: HandoffSource,
): Record<string, unknown> {
  return {
    ...payload,
    idempotencyKey:
      typeof payload.idempotencyKey === 'string' && payload.idempotencyKey
        ? payload.idempotencyKey
        : createIdempotencyKey(),
    sentAt: new Date().toISOString(),
    source,
  };
}

/**
 * Cabeçalhos para autenticar a chamada ao webhook do n8n.
 * O segredo fica exclusivamente no servidor.
 * A `idempotencyKey` também trafega como cabeçalho para permitir deduplicação
 * no próprio n8n, caso o workflow esteja configurado para isso.
 */
export function buildN8nHeaders(
  secret: string | undefined,
  idempotencyKey?: string,
): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (secret) headers['x-n8n-secret'] = secret;
  if (idempotencyKey) headers['x-idempotency-key'] = idempotencyKey;
  return headers;
}

export interface PostToN8nOptions {
  retries?: number;
  fetchImpl?: typeof fetch;
  /** Tempo máximo por tentativa em ms. `0` desativa o timeout. */
  timeoutMs?: number;
}

/**
 * Executa o POST ao n8n com retentativas para 5xx/erro de rede.
 * Não retenta 4xx (erro determinístico de payload/autenticação).
 *
 * Toda tentativa tem timeout: sem isso, uma requisição que nunca responde
 * segura o request indefinidamente e amplia a janela em que uma retentativa
 * ou o fallback do cliente podem duplicar a execução no n8n.
 */
export async function postToN8n(
  webhookUrl: string,
  body: unknown,
  secret: string | undefined,
  options: PostToN8nOptions = {},
): Promise<HandoffResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const retries = options.retries ?? 2;
  const timeoutMs = options.timeoutMs ?? 10_000;

  const bodyRecord =
    typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const idempotencyKey =
    typeof bodyRecord.idempotencyKey === 'string'
      ? bodyRecord.idempotencyKey
      : undefined;

  let lastError = 'Falha desconhecida ao chamar o n8n';

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = timeoutMs > 0 ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

    try {
      const response = await fetchImpl(webhookUrl, {
        method: 'POST',
        headers: buildN8nHeaders(secret, idempotencyKey),
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined,
      });

      if (response.ok) return { ok: true, code: 'ok' };

      // 4xx não deve ser retentado.
      if (response.status >= 400 && response.status < 500) {
        return {
          ok: false,
          code: 'upstream_error',
          message: `n8n respondeu ${response.status}`,
        };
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
      const backoffMs = 250 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }

  return { ok: false, code: 'upstream_error', message: lastError };
}

export interface DeliverHandoffParams {
  webhookUrl: string;
  body: Record<string, unknown>;
  secret?: string;
  source: HandoffSource;
  /** Quando ausente, o handoff é enviado sem deduplicação. */
  store?: HandoffIdempotencyStore | null;
  retries?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Orquestrador canônico do handoff: reivindica a chave de idempotência, envia
 * ao n8n e registra o resultado. Os dois caminhos de servidor (Edge Function e
 * Pages Function) DEVEM usar esta função para não divergirem.
 *
 * Decisões:
 *  - `duplicate`: o envio já foi entregue; não reenvia (evita duplicação).
 *  - `in_flight`: há envio em curso; não reenvia e informa o chamador para
 *    tentar novamente depois, em vez de disparar uma segunda execução.
 *  - `stale`: envio anterior provavelmente travou; assume a chave e reenvia.
 *  - Falha do store (ex.: tabela ausente) degrada para envio normal, para não
 *    derrubar o formulário público, e é registrada pelo chamador.
 */
export async function deliverHandoff(
  params: DeliverHandoffParams,
): Promise<HandoffResult> {
  const { webhookUrl, body, secret, source, store } = params;

  const key =
    typeof body.idempotencyKey === 'string' && body.idempotencyKey
      ? body.idempotencyKey
      : createIdempotencyKey();

  if (!body.idempotencyKey) body.idempotencyKey = key;

  if (store) {
    let claim: HandoffClaimStatus = 'claimed';
    try {
      claim = await store.claim({
        key,
        source,
        requestHash: hashHandoffPayload(body),
      });
    } catch {
      // Store indisponível: não bloqueia o envio, mas a deduplicação fica
      // prejudicada. O chamador registra o alerta.
      claim = 'claimed';
    }

    if (claim === 'duplicate') {
      return { ok: true, code: 'duplicate', deduplicated: true };
    }
    if (claim === 'in_flight') {
      return {
        ok: false,
        code: 'upstream_error',
        message: 'Handoff em processamento',
      };
    }
  }

  const result = await postToN8n(webhookUrl, body, secret, {
    retries: params.retries,
    timeoutMs: params.timeoutMs,
    fetchImpl: params.fetchImpl,
  });

  if (store) {
    try {
      await store.complete({
        key,
        delivered: result.ok,
        error: result.message ?? null,
      });
    } catch {
      // Falha ao registrar o resultado não invalida a entrega já feita.
    }
  }

  return result;
}

/**
 * Store de idempotência baseado nas RPCs `claim_handoff_idempotency` e
 * `complete_handoff_idempotency` (migration 20261113000001_handoff_idempotency).
 *
 * Recebe um cliente com `rpc()` — compatível com `@supabase/supabase-js` e com
 * um cliente equivalente criado dentro de uma Edge Function.
 */
export function createSupabaseIdempotencyStore(
  client: {
    rpc: (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
  } | null,
): HandoffIdempotencyStore | null {
  if (!client) return null;

  return {
    async claim({ key, source, requestHash }) {
      const { data, error } = await client.rpc('claim_handoff_idempotency', {
        p_key: key,
        p_source: source,
        p_request_hash: requestHash ?? null,
      });
      if (error) throw new Error(error.message);
      const rows = Array.isArray(data) ? data : data ? [data] : [];
      const status = (rows[0] as { claim_status?: string } | undefined)?.claim_status;
      if (
        status === 'duplicate' ||
        status === 'in_flight' ||
        status === 'stale'
      ) {
        return status;
      }
      return 'claimed';
    },
    async complete({ key, delivered, error }) {
      const { error: rpcError } = await client.rpc(
        'complete_handoff_idempotency',
        {
          p_key: key,
          p_delivered: delivered,
          p_error: error ?? null,
        },
      );
      if (rpcError) throw new Error(rpcError.message);
    },
  };
}