import { useCallback, useEffect, useState } from 'react';
import { Headphones, Clock, User, MessageSquare } from 'lucide-react';
import { ModuleWorkspace } from '@/components/legacy/portal/ModuleWorkspace';
import { ContentBoundary } from '@/components/feedback/ContentBoundary';
import { DashboardSection } from '@/components/dashboard/DashboardSection';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { normalizeError } from '@/lib/error-normalizer';
import { chatRepository, type ChatRoom } from '@/repositories/chat.repository';
import { OperatorChatPanel } from '@/modules/suporte/components/OperatorChatPanel';
import type { ChatRoom as ChatRoomType } from '@/types/chat';

function toChatRoomType(room: ChatRoom): ChatRoomType {
  return {
    id: room.id,
    visitorId: room.visitorId ?? '',
    agentId: room.assignedTo,
    status: room.status,
    subject: room.subject,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

function areaLabel(area: string | null): string {
  const labels: Record<string, string> = {
    central: 'Central',
    rh: 'RH',
    financeiro: 'Financeiro',
    comercial: 'Comercial',
    suporte: 'Suporte',
  };
  return area ? (labels[area] ?? area) : 'Geral';
}

function formatWaitTime(createdAt: string): string {
  const diff = Date.now() - new Date(createdAt).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'agora';
  if (minutes === 1) return 'há 1 min';
  return `há ${minutes} min`;
}

export function ChatQueuePage() {
  const { currentTenantId, user } = useAuth();
  const [waitingRooms, setWaitingRooms] = useState<ChatRoom[]>([]);
  const [activeRooms, setActiveRooms] = useState<ChatRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Aviso não-bloqueante de operação (atribuir/liberar/encerrar): a fila
  // continua visível e atualizada; diferente de `error`, que ocupa a tela.
  const [notice, setNotice] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [openRoom, setOpenRoom] = useState<ChatRoomType | null>(null);

  const loadRooms = useCallback(async () => {
    if (!currentTenantId || !user) {
      setWaitingRooms([]);
      setActiveRooms([]);
      setError(null);
      setNotice(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setNotice(null);
    try {
      const [waiting, active] = await Promise.all([
        chatRepository.findWaitingRooms(currentTenantId),
        chatRepository.findActiveRooms(currentTenantId, user.id),
      ]);
      setWaitingRooms(waiting);
      setActiveRooms(active);
    } catch (loadError) {
      setError(normalizeError(loadError).userMessage);
    } finally {
      setIsLoading(false);
    }
  }, [currentTenantId, user]);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const handleAssign = useCallback(
    async (roomId: string) => {
      if (!currentTenantId || !user) return;

      setAssigningId(roomId);
      try {
        const assignedRoom = await chatRepository.assignOperator(
          roomId,
          user.id,
          currentTenantId,
        );
        await loadRooms();
        // Abre a conversa após atribuição bem-sucedida
        setOpenRoom(toChatRoomType(assignedRoom));
      } catch (assignError) {
        // Se a atribuição falhou (ex.: sala já assumida por outro operador),
        // atualiza a fila, avisa sem bloquear a lista e não abre a conversa.
        const message = normalizeError(assignError).userMessage;
        await loadRooms();
        setNotice(message);
      } finally {
        setAssigningId(null);
      }
    },
    [currentTenantId, user, loadRooms],
  );

  const handleOpenActive = useCallback((room: ChatRoom) => {
    setOpenRoom(toChatRoomType(room));
  }, []);

  const handleRelease = useCallback(
    async (roomId: string): Promise<boolean> => {
      if (!currentTenantId) return false;
      try {
        await chatRepository.releaseRoom(roomId, currentTenantId);
        await loadRooms();
        return true;
      } catch (releaseError) {
        const message = normalizeError(releaseError).userMessage;
        await loadRooms();
        setNotice(message);
        return false;
      }
    },
    [currentTenantId, loadRooms],
  );

  const handleCloseRoom = useCallback(
    async (roomId: string): Promise<boolean> => {
      if (!currentTenantId) return false;
      try {
        await chatRepository.closeRoom(roomId, currentTenantId);
        await loadRooms();
        return true;
      } catch (closeError) {
        const message = normalizeError(closeError).userMessage;
        await loadRooms();
        setNotice(message);
        return false;
      }
    },
    [currentTenantId, loadRooms],
  );

  const state = error
    ? 'error'
    : isLoading
      ? 'loading'
      : waitingRooms.length === 0 && activeRooms.length === 0
        ? 'empty'
        : 'success';

  return (
    <ModuleWorkspace
      title="Fila de Atendimento"
      description="Salas de chat aguardando atendimento humano e conversas ativas."
      icon={Headphones}
      breadcrumbItems={[]}
    >
      {notice && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700"
        >
          {notice}
        </p>
      )}
      {openRoom && (
        <div className="mb-6 h-[600px]">
          <OperatorChatPanel
            key={openRoom.id}
            room={openRoom}
            onClose={() => setOpenRoom(null)}
            onRelease={handleRelease}
            onCloseRoom={handleCloseRoom}
          />
        </div>
      )}
      <ContentBoundary
        status={state}
        error={error}
        onRetry={() => void loadRooms()}
        homeRoute="/dashboard/suporte"
        emptyTitle={
          currentTenantId ? 'Nenhuma sala na fila' : 'Tenant não selecionado'
        }
        emptyDescription={
          currentTenantId
            ? 'Não há salas aguardando atendimento neste momento. Novas conversas aparecerão aqui automaticamente.'
            : 'Selecione um tenant para consultar a fila de atendimento.'
        }
        className="w-full min-w-0 space-y-7"
      >
        {waitingRooms.length > 0 && (
          <DashboardSection
            title="Aguardando atendimento"
            description="Salas criadas por visitantes que aguardam um operador."
          >
            <div className="space-y-3">
              {waitingRooms.map((room) => (
                <div
                  key={room.id}
                  className="border-border bg-card flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="text-muted-foreground h-4 w-4" />
                      <span className="text-foreground truncate font-medium">
                        {room.subject || 'Atendimento humano'}
                      </span>
                      <Badge variant="secondary">{areaLabel(room.area)}</Badge>
                    </div>
                    <div className="text-muted-foreground mt-1 flex items-center gap-3 text-sm">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatWaitTime(room.createdAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        Visitante {room.visitorId?.slice(0, 8) ?? 'anônimo'}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleAssign(room.id)}
                    disabled={assigningId === room.id}
                  >
                    {assigningId === room.id
                      ? 'Assumindo...'
                      : 'Assumir atendimento'}
                  </Button>
                </div>
              ))}
            </div>
          </DashboardSection>
        )}

        {activeRooms.length > 0 && (
          <DashboardSection
            title="Em atendimento"
            description="Conversas que você assumiu e estão ativas. Clique para retomar."
          >
            <div className="space-y-3">
              {activeRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => handleOpenActive(room)}
                  className="border-border bg-card hover:bg-muted/50 focus-visible:ring-primary flex w-full items-center justify-between rounded-lg border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="text-primary h-4 w-4" />
                      <span className="text-foreground truncate font-medium">
                        {room.subject || 'Atendimento humano'}
                      </span>
                      <Badge variant="default">{areaLabel(room.area)}</Badge>
                    </div>
                    <div className="text-muted-foreground mt-1 flex items-center gap-3 text-sm">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Iniciado {formatWaitTime(room.updatedAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        Visitante {room.visitorId?.slice(0, 8) ?? 'anônimo'}
                      </span>
                    </div>
                  </div>
                  <Badge variant="success">Ativo</Badge>
                </button>
              ))}
            </div>
          </DashboardSection>
        )}
      </ContentBoundary>
    </ModuleWorkspace>
  );
}

export default ChatQueuePage;
