import { getSupabaseClient } from '@/lib/supabase';

export interface PublicSupportSession {
  roomId: string;
  visitorToken: string;
  expiresAt: string;
  protocol: string;
}

export interface PublicSupportMessage {
  id: string;
  content: string;
  senderType: 'user' | 'agent' | 'assistant' | 'system';
  createdAt: string;
}

function publicSupportEndpoint(path: string): string {
  const base = String(import.meta.env.VITE_SUPABASE_URL || '').replace(
    /\/$/,
    '',
  );
  if (!base) throw new Error('Supabase não configurado.');
  return `${base}/functions/v1/chat-room-messages${path}`;
}

function publicHeaders(token: string): Record<string, string> {
  const key = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '');
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'x-chat-visitor-token': token,
    'Content-Type': 'application/json',
  };
}

function normalizePublicMessages(data: unknown): PublicSupportMessage[] {
  const rows =
    data &&
    typeof data === 'object' &&
    Array.isArray((data as { messages?: unknown }).messages)
      ? (data as { messages: unknown[] }).messages
      : [];
  return rows.flatMap((row) => {
    if (!row || typeof row !== 'object') return [];
    const value = row as Record<string, unknown>;
    const senderType = value.sender_type;
    if (
      senderType !== 'user' &&
      senderType !== 'agent' &&
      senderType !== 'assistant' &&
      senderType !== 'system'
    )
      return [];
    return [
      {
        id: String(value.id ?? ''),
        content: String(value.content ?? ''),
        senderType,
        createdAt: String(value.created_at ?? ''),
      },
    ];
  });
}

export async function createPublicSupportSession(input?: {
  subject?: string;
  name?: string;
  email?: string;
}): Promise<PublicSupportSession> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase não configurado.');

  const { data, error } = await supabase.functions.invoke(
    'public-support-session',
    {
      body: {
        subject: input?.subject?.trim().slice(0, 160) || undefined,
        name: input?.name?.trim().slice(0, 160) || undefined,
        email: input?.email?.trim().slice(0, 320) || undefined,
      },
    },
  );
  if (
    error ||
    !data?.ok ||
    typeof data.visitorToken !== 'string' ||
    typeof data.room?.id !== 'string'
  ) {
    throw new Error(
      data?.error === 'chat_schema_unavailable'
        ? 'Atendimento público indisponível no momento.'
        : 'Não foi possível iniciar o atendimento.',
    );
  }
  return {
    roomId: data.room.id,
    visitorToken: data.visitorToken,
    expiresAt: String(data.visitorTokenExpiresAt ?? ''),
    protocol: String(data.protocol ?? ''),
  };
}

export function isPublicSupportEnabled(): boolean {
  return import.meta.env.VITE_PUBLIC_SUPPORT_ENABLED === 'true';
}

export async function listPublicSupportMessages(
  session: PublicSupportSession,
): Promise<PublicSupportMessage[]> {
  const response = await fetch(
    publicSupportEndpoint(`?roomId=${encodeURIComponent(session.roomId)}`),
    {
      method: 'GET',
      headers: publicHeaders(session.visitorToken),
    },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.ok !== true)
    throw new Error('Não foi possível recuperar o histórico do atendimento.');
  return normalizePublicMessages(data);
}

export async function sendPublicSupportMessage(
  session: PublicSupportSession,
  content: string,
): Promise<PublicSupportMessage> {
  const clean = content.trim();
  if (!clean || clean.length > 4000)
    throw new Error('A mensagem deve ter entre 1 e 4.000 caracteres.');
  const response = await fetch(publicSupportEndpoint(''), {
    method: 'POST',
    headers: publicHeaders(session.visitorToken),
    body: JSON.stringify({ roomId: session.roomId, content: clean }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.ok !== true || !data.message)
    throw new Error('Mensagem não persistida.');
  return normalizePublicMessages({ messages: [data.message] })[0];
}
