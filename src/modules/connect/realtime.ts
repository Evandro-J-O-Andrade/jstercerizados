import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export function createPrivateConnectRoomChannel(
  supabase: SupabaseClient,
  roomId: string,
  onMessage: (payload: { new: Record<string, unknown> }) => void,
): RealtimeChannel {
  return supabase
    .channel(`jse-connect-room-${roomId}`, { config: { private: true } })
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `room_id=eq.${roomId}`,
      },
      onMessage,
    );
}
