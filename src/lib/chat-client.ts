import { normalizeError } from './error-normalizer';
import { getSupabaseClient } from './supabase';
import {
  CHAT_ACTION_HREFS,
  CHAT_MAX_BODY_BYTES,
  CHAT_MAX_HISTORY,
  CHAT_MAX_MESSAGE_LENGTH,
  CHAT_ROUTES,
  type ChatAction,
  type ChatResponse,
} from '../types/chat';

const CHAT_TIMEOUT_MS = 25_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('Tempo limite do chat excedido.')),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  }) as Promise<T>;
}

/**
 * Valida a resposta do chat em ambos os ambientes (dev e prod).
 * O texto é obrigatório; metadados opcionais passam somente pela allowlist.
 */
function validateChatResponse(data: unknown, context: string): ChatResponse {
  if (!data || typeof data !== 'object') {
    return { ok: false, error: `Resposta inválida do servidor (${context}).` };
  }

  const responseData = data as Record<string, unknown>;

  if (responseData.ok !== true) {
    return {
      ok: false,
      error:
        typeof responseData.error === 'string'
          ? responseData.error
          : `Erro na resposta do chat (${context}).`,
    };
  }

  if (typeof responseData.reply !== 'string' || !responseData.reply.trim()) {
    return { ok: false, error: 'empty_reply' };
  }

  const route = CHAT_ROUTES.find((allowed) => allowed === responseData.route);
  const actions: ChatAction[] = [];
  if (Array.isArray(responseData.actions)) {
    for (const candidate of responseData.actions as unknown[]) {
      if (!candidate || typeof candidate !== 'object') continue;
      const action = candidate as Record<string, unknown>;
      if (action.type !== 'navigate' || typeof action.label !== 'string')
        continue;
      const href = CHAT_ACTION_HREFS.find((allowed) => allowed === action.href);
      const label = action.label.trim();
      if (href && label && label.length <= 120)
        actions.push({ type: 'navigate', href, label });
    }
  }

  return {
    ok: true,
    reply: responseData.reply,
    ...(route && { route }),
    ...(actions.length > 0 && { actions }),
  };
}

export async function sendChatRequest(
  messages: Array<{ role: string; content: string }>,
): Promise<ChatResponse> {
  try {
    const latest = messages[messages.length - 1];
    if (latest && latest.content.length > CHAT_MAX_MESSAGE_LENGTH) {
      return {
        ok: false,
        error: 'Envie uma mensagem com até 4.000 caracteres.',
      };
    }

    // A rejected past turn stays visible in the widget, but is not sent as context.
    const recent = messages
      .slice(-CHAT_MAX_HISTORY)
      .filter((message) => message.content.length <= CHAT_MAX_MESSAGE_LENGTH);
    const encoder = new TextEncoder();
    // Preserve the latest message; drop old turns before exceeding the Edge budget.
    while (
      recent.length > 1 &&
      encoder.encode(JSON.stringify({ messages: recent })).length >
        CHAT_MAX_BODY_BYTES
    ) {
      recent.shift();
    }
    const body = { messages: recent };

    if (import.meta.env.DEV) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify(body),
      }).finally(() => clearTimeout(timeout));

      const data = (await response.json()) as ChatResponse;

      if (!response.ok) {
        const normalized = normalizeError({
          status: response.status,
          error: data.error,
        });
        return { ok: false, error: normalized.userMessage };
      }

      return validateChatResponse(data, 'dev');
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: 'Supabase não configurado.' };
    }

    const { data, error } = await withTimeout(
      supabase.functions.invoke('chat', {
        body,
        method: 'POST',
      }),
      CHAT_TIMEOUT_MS,
    );

    if (error) {
      const normalized = normalizeError(error);
      return { ok: false, error: normalized.userMessage };
    }

    return validateChatResponse(data, 'prod');
  } catch (error) {
    const normalized = normalizeError(error);
    return { ok: false, error: normalized.userMessage };
  }
}
