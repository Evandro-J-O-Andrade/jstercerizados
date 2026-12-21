import { useEffect, useRef, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import { normalizeError } from '@/lib/error-normalizer';
import { normalizeChatResponse } from '@/lib/chat-response-normalizer';
import type { ChatMessage, ChatRoom } from '@/types/chat';
import type { SupabaseClient } from '@supabase/supabase-js';

function normalizeRoom(row: Record<string, unknown>): ChatRoom {
  return {
    id: String(row.id ?? ''),
    visitorId: String(row.visitor_id ?? row.visitorId ?? ''),
    // O banco usa snake_case assigned_to (conforme migration 20261210000001 e schema legado)
    agentId: row.assigned_to == null ? null : String(row.assigned_to),
    status:
      row.status === 'active' || row.status === 'closed'
        ? row.status
        : 'waiting',
    subject: typeof row.subject === 'string' ? row.subject : null,
    createdAt: String(row.created_at ?? row.createdAt ?? ''),
    updatedAt: String(row.updated_at ?? row.updatedAt ?? ''),
  };
}

const VALID_ROLES: ChatMessage['role'][] = [
  'visitor',
  'agent',
  'assistant',
  'user',
  'system',
];

function normalizeMessage(row: Record<string, unknown>): ChatMessage {
  const role = VALID_ROLES.includes(row.role as ChatMessage['role'])
    ? (row.role as ChatMessage['role'])
    : 'user';
  return {
    id: String(row.id ?? ''),
    roomId: String(row.room_id ?? row.roomId ?? ''),
    role,
    content: normalizeChatResponse(
      typeof row.content === 'string' ? row.content : '',
    ),
    createdAt: String(row.created_at ?? row.createdAt ?? ''),
  };
}

export function useRealtimeChat(
  roomId: string | null,
  senderRole: 'user' | 'agent' = 'user',
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const channelRef = useRef<ReturnType<SupabaseClient['channel']> | null>(null);
  // tenant_id é NOT NULL em chat_messages (DDL legado 20250101_chat.sql):
  // o insert precisa incluí-lo, derivado da sala carregada — nunca do navegador.
  const tenantIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!roomId) {
      setMessages([]);
      setRoom(null);
      tenantIdRef.current = null;
      return;
    }

    // Troca de sala: não vazar histórico/estado da sala anterior.
    setMessages([]);
    setRoom(null);
    tenantIdRef.current = null;
    setLoading(true);
    setError(null);
    const supabase = getSupabaseClient();

    if (!supabase) {
      setLoading(false);
      return;
    }

    const loadInitialData = async () => {
      try {
        const { data: roomData, error: roomError } = await supabase
          .from('chat_rooms')
          .select('*')
          .eq('id', roomId)
          .single();

        if (roomError) {
          throw roomError;
        }
        if (roomData) {
          const roomRow = roomData as Record<string, unknown>;
          if (typeof roomRow.tenant_id === 'string') {
            tenantIdRef.current = roomRow.tenant_id;
          }
          setRoom(normalizeRoom(roomRow));
        }

        const { data: messagesData, error: messagesError } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('room_id', roomId)
          .order('created_at', { ascending: true });

        if (messagesError) {
          throw messagesError;
        }
        if (messagesData) {
          setMessages(
            messagesData.map((msg) =>
              normalizeMessage(msg as Record<string, unknown>),
            ),
          );
        }
      } catch (err) {
        const normalized = normalizeError(err);
        setError(normalized.userMessage);
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();

    const channel = supabase
      .channel(`chat-room-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          if (typeof payload.new.tenant_id === 'string') {
            tenantIdRef.current = payload.new.tenant_id;
          }
          setRoom(normalizeRoom(payload.new));
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          const newMessage = normalizeMessage(payload.new);
          setMessages((prev) => {
            if (prev.some((message) => message.id === newMessage.id))
              return prev;
            return [...prev, newMessage];
          });
        },
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [roomId]);

  const sendMessage = async (content: string): Promise<boolean> => {
    if (!roomId || !content.trim() || sending) return false;

    const supabase = getSupabaseClient();
    if (!supabase) return false;

    setSending(true);
    setError(null);
    try {
      // Resolve o tenant a partir da sala (cache do carregamento inicial);
      // se ainda não carregou, consulta a sala uma única vez.
      let tenantId = tenantIdRef.current;
      if (!tenantId) {
        const { data: roomRow } = await supabase
          .from('chat_rooms')
          .select('tenant_id')
          .eq('id', roomId)
          .maybeSingle();
        const resolved = (roomRow as Record<string, unknown> | null)?.tenant_id;
        tenantId = typeof resolved === 'string' ? resolved : null;
        if (tenantId) tenantIdRef.current = tenantId;
      }

      const { error } = await supabase.from('chat_messages').insert({
        room_id: roomId,
        ...(tenantId ? { tenant_id: tenantId } : {}),
        role: senderRole,
        content: content.trim(),
      });

      if (error) {
        throw error;
      }
      return true;
    } catch (err) {
      const normalized = normalizeError(err);
      setError(normalized.userMessage);
      return false;
    } finally {
      setSending(false);
    }
  };

  const closeRoom = async () => {
    if (!roomId) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;

    try {
      const { error } = await supabase
        .from('chat_rooms')
        .update({ status: 'closed', updated_at: new Date().toISOString() })
        .eq('id', roomId);

      if (error) {
        throw error;
      }
    } catch (err) {
      const normalized = normalizeError(err);
      setError(normalized.userMessage);
    }
  };

  return {
    messages,
    room,
    loading,
    sending,
    error,
    sendMessage,
    closeRoom,
  };
}
