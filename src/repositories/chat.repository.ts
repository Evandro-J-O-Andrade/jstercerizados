import { getSupabaseClient } from '@/lib/supabase';

export interface ChatRoomRow {
  id: string;
  tenant_id: string;
  visitor_id: string | null;
  subject: string | null;
  status: 'waiting' | 'active' | 'closed';
  area: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatRoom {
  id: string;
  tenantId: string;
  visitorId: string | null;
  subject: string | null;
  status: 'waiting' | 'active' | 'closed';
  area: string | null;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
}

function normalizeChatRoom(row: ChatRoomRow): ChatRoom {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    visitorId: row.visitor_id,
    subject: row.subject,
    status: row.status,
    area: row.area,
    assignedTo: row.assigned_to,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Repositório de chat para atendimento humano.
 * Operações de fila e atribuição ao operador.
 */
export const chatRepository = {
  /**
   * Lista salas aguardando atendimento na fila do tenant.
   * Apenas salas com status 'waiting' e sem operador atribuído.
   */
  async findWaitingRooms(tenantId: string): Promise<ChatRoom[]> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client not available');

    const { data, error } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('status', 'waiting')
      .is('assigned_to', null)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data ?? []).map((row) => normalizeChatRoom(row as ChatRoomRow));
  },

  /**
   * Lista salas ativas atribuídas ao operador.
   */
  async findActiveRooms(
    tenantId: string,
    operatorId: string,
  ): Promise<ChatRoom[]> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client not available');

    const { data, error } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('assigned_to', operatorId)
      .eq('status', 'active')
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data ?? []).map((row) => normalizeChatRoom(row as ChatRoomRow));
  },

  /**
   * Atribui operador à sala e muda status para 'active'.
   * Operação transacional: apenas funciona se a sala estiver 'waiting' e sem operador.
   */
  async assignOperator(
    roomId: string,
    operatorId: string,
    tenantId: string,
  ): Promise<ChatRoom> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client not available');

    const { data, error } = await supabase
      .from('chat_rooms')
      .update({
        assigned_to: operatorId,
        status: 'active',
        updated_at: new Date().toISOString(),
      })
      .eq('id', roomId)
      .eq('tenant_id', tenantId)
      .eq('status', 'waiting')
      .is('assigned_to', null)
      .select('*')
      .single();

    if (error) {
      // Se nenhuma linha foi atualizada, a sala já foi assumida ou não existe
      if (error.code === 'PGRST116') {
        throw new Error(
          'Sala já foi assumida por outro operador ou não está disponível',
        );
      }
      throw error;
    }

    return normalizeChatRoom(data as ChatRoomRow);
  },

  /**
   * Libera a sala (remove operador e volta para fila).
   * Útil para transferência ou encerramento por timeout.
   */
  async releaseRoom(roomId: string, tenantId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client not available');

    const { data, error } = await supabase
      .from('chat_rooms')
      .update({
        assigned_to: null,
        status: 'waiting',
        updated_at: new Date().toISOString(),
      })
      .eq('id', roomId)
      .eq('tenant_id', tenantId)
      .eq('status', 'active')
      .select('id');

    if (error) throw error;
    // Nenhuma linha afetada: a sala já saiu do estado 'active' (outro operador
    // liberou/encerrou) — não reportar sucesso falso.
    if (!data || data.length === 0) {
      throw new Error(
        'Esta sala não está mais em atendimento ativo neste tenant',
      );
    }
  },

  /**
   * Encerra a sala de atendimento.
   */
  async closeRoom(roomId: string, tenantId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client not available');

    const { data, error } = await supabase
      .from('chat_rooms')
      .update({
        status: 'closed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', roomId)
      .eq('tenant_id', tenantId)
      .select('id');

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error('Sala não encontrada neste tenant');
    }
  },

  /**
   * Busca sala por ID dentro do tenant.
   */
  async findById(roomId: string, tenantId: string): Promise<ChatRoom | null> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client not available');

    const { data, error } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('id', roomId)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (error) throw error;
    return data ? normalizeChatRoom(data as ChatRoomRow) : null;
  },
};
