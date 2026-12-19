import { getSupabaseClient } from '@/lib/supabase';
import type {
  ConnectMessage,
  ConnectMessageInput,
  ConnectParticipant,
  ConnectRoom,
} from './types';

type PersonIdRow = { id: string };

function requireClient() {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client not available');
  return supabase;
}

async function currentPersonId(): Promise<string> {
  const supabase = requireClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user)
    throw userError ?? new Error('Usuário não autenticado');

  const { data, error } = await supabase
    .from('people')
    .select('id')
    .eq('auth_user_id', userData.user.id)
    .single();
  if (error || !data)
    throw error ?? new Error('Pessoa autenticada não encontrada');
  return (data as PersonIdRow).id;
}

function normalizeRoom(row: Record<string, unknown>): ConnectRoom {
  return {
    id: String(row.id ?? ''),
    tenantId: String(row.tenant_id ?? ''),
    createdByPersonId: String(row.created_by_person_id ?? ''),
    title: typeof row.title === 'string' ? row.title : null,
    type: String(row.type ?? ''),
    status: String(row.status ?? ''),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

function normalizeParticipant(
  row: Record<string, unknown>,
): ConnectParticipant {
  return {
    id: String(row.id ?? ''),
    roomId: String(row.room_id ?? ''),
    personId: String(row.person_id ?? ''),
    displayName: typeof row.display_name === 'string' ? row.display_name : null,
    createdAt: String(row.created_at ?? ''),
  };
}

function normalizeMessage(row: Record<string, unknown>): ConnectMessage {
  const senderType = row.sender_type;
  if (
    senderType !== 'user' &&
    senderType !== 'agent' &&
    senderType !== 'assistant' &&
    senderType !== 'system'
  ) {
    throw new Error('Tipo de remetente inválido');
  }
  return {
    id: String(row.id ?? ''),
    roomId: String(row.room_id ?? ''),
    senderPersonId:
      typeof row.sender_person_id === 'string' ? row.sender_person_id : null,
    senderType,
    content: String(row.content ?? ''),
    metadata:
      row.metadata &&
      typeof row.metadata === 'object' &&
      !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
    createdAt: String(row.created_at ?? ''),
  };
}

export const connectRepository = {
  async listMyRooms(): Promise<ConnectRoom[]> {
    const supabase = requireClient();
    const personId = await currentPersonId();
    const { data: memberships, error: membershipError } = await supabase
      .from('chat_participants')
      .select('room_id')
      .eq('person_id', personId);
    if (membershipError) throw membershipError;
    const roomIds = (memberships ?? [])
      .map((row) => String((row as Record<string, unknown>).room_id ?? ''))
      .filter(Boolean);
    if (roomIds.length === 0) return [];

    const { data, error } = await supabase
      .from('chat_rooms')
      .select(
        'id,tenant_id,created_by_person_id,title,type,status,created_at,updated_at',
      )
      .in('id', roomIds)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) =>
      normalizeRoom(row as Record<string, unknown>),
    );
  },

  async listParticipants(roomId: string): Promise<ConnectParticipant[]> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('chat_participants')
      .select('id,room_id,person_id,display_name,created_at')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row) =>
      normalizeParticipant(row as Record<string, unknown>),
    );
  },

  async listSupportQueue(): Promise<ConnectRoom[]> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('chat_rooms')
      .select(
        'id,tenant_id,created_by_person_id,title,type,status,created_at,updated_at',
      )
      .eq('type', 'human')
      .neq('status', 'closed')
      .order('updated_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row) =>
      normalizeRoom(row as Record<string, unknown>),
    );
  },

  async claimRoom(roomId: string): Promise<void> {
    if (!roomId) throw new Error('Sala inválida');
    const supabase = requireClient();
    const { error } = await supabase.rpc('claim_chat_room', {
      p_room_id: roomId,
    });
    if (error) throw error;
  },

  async listMessages(roomId: string): Promise<ConnectMessage[]> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('chat_messages')
      .select(
        'id,room_id,sender_person_id,sender_type,content,metadata,created_at',
      )
      .eq('room_id', roomId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row) =>
      normalizeMessage(row as Record<string, unknown>),
    );
  },

  async sendMessage(input: ConnectMessageInput): Promise<ConnectMessage> {
    const supabase = requireClient();
    const content = input.content.trim();
    if (!input.roomId || !content) throw new Error('Mensagem vazia');
    if (content.length > 4_000) throw new Error('Mensagem acima do limite');
    const personId = await currentPersonId();
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        room_id: input.roomId,
        sender_person_id: personId,
        sender_type: 'agent',
        content,
        metadata: {},
      })
      .select(
        'id,room_id,sender_person_id,sender_type,content,metadata,created_at',
      )
      .single();
    if (error || !data) throw error ?? new Error('Mensagem não persistida');
    return normalizeMessage(data as Record<string, unknown>);
  },
};
