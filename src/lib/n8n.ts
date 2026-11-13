import { normalizeError } from './error-normalizer';
import { getSupabaseClient } from './supabase';
import { buildHandoffEnvelope } from './handoff-contract';

const EDGE_FUNCTION_TIMEOUT_MS = 10_000;

interface NormalizedError {
  ok: false;
  reason: string;
}

interface NormalizedSuccess {
  ok: true;
  deduplicated?: boolean;
}

type SendResult = NormalizedSuccess | NormalizedError;

/** Extrai o status HTTP de um erro de Functions sem depender da classe. */
function errorStatus(error: unknown): number | undefined {
  const context = (error as { context?: { status?: number } } | null)?.context;
  return typeof context?.status === 'number' ? context.status : undefined;
}

/**
 * Rejeita a promessa após `ms`, sem esperar uma resposta que nunca chega.
 *
 * Não aborta a requisição subjacente (o supabase-js não expõe `signal` de
 * forma estável); a deduplicação por `idempotencyKey` no servidor é o que
 * garante que um envio tardio não execute o workflow duas vezes.
 */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Timeout de ${ms}ms ao chamar o handoff`)),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  }) as Promise<T>;
}

/**
 * Encaminha payloads de handoff/contato para automação (n8n).
 *
 * - DEV: usa /api/handoff (functions/api/handoff.ts / plataforma local).
 * - PROD: usa Supabase Edge Function handoff (supabase/functions/handoff);
 *   fallback para /api/handoff quando a edge function não estiver disponível.
 *
 * O cliente envia apenas o payload de negócio + `idempotencyKey`, gerado uma
 * única vez por envio lógico e reaproveitado no fallback. `sentAt` e `source`
 * são carimbados no servidor (ver handoff-contract.ts).
 *
 * O fallback NÃO é acionado em erro determinístico do cliente (4xx): nesse caso
 * o servidor já rejeitou o payload e reenviar apenas repetiria a rejeição.
 */
export async function sendToN8n(
  payload: Record<string, unknown>,
): Promise<SendResult> {
  const body = buildHandoffEnvelope(payload);

  const postApiHandoff = async (): Promise<SendResult> => {
    const response = await fetch('/api/handoff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const normalized = normalizeError({
        status: response.status,
        error: (data as { error?: string })?.error,
      });
      return { ok: false as const, reason: normalized.userMessage };
    }
    return {
      ok: true as const,
      deduplicated: (data as { deduplicated?: boolean })?.deduplicated,
    };
  };

  try {
    if (import.meta.env.DEV) {
      return await postApiHandoff();
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      let invokeError: unknown = null;
      try {
        const { data, error } = await withTimeout(
          supabase.functions.invoke('handoff', {
            body,
            method: 'POST',
          }),
          EDGE_FUNCTION_TIMEOUT_MS,
        );
        invokeError = error;
        if (!error) {
          return {
            ok: true as const,
            deduplicated: (data as { deduplicated?: boolean } | null)
              ?.deduplicated,
          };
        }
      } catch (error) {
        // Timeout ou falha de rede: a requisição pode ter chegado ao servidor.
        invokeError = error;
      }

      // 4xx é resposta definitiva do servidor: não reenviar.
      const status = errorStatus(invokeError);
      if (typeof status === 'number' && status >= 400 && status < 500) {
        return {
          ok: false as const,
          reason: normalizeError(invokeError).userMessage,
        };
      }

      // Falha de transporte/5xx: tenta o caminho alternativo. O envio usa a
      // MESMA `idempotencyKey`, então o servidor deduplica se a primeira
      // tentativa tiver sido processada.
      try {
        const fallback = await postApiHandoff();
        if (fallback.ok) return fallback;
      } catch {
        // mantém erro original da edge function abaixo
      }
      const normalized = normalizeError(invokeError);
      return { ok: false as const, reason: normalized.userMessage };
    }

    return await postApiHandoff();
  } catch (error) {
    const normalized = normalizeError(error);
    return { ok: false as const, reason: normalized.userMessage };
  }
}