import { useEffect, useRef, useState } from 'react';
import { Send, X, User, Headphones, Bot, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils';
import { useRealtimeChat } from '@/hooks/useRealtimeChat';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import type { ChatRoom } from '@/types/chat';

interface OperatorChatPanelProps {
  room: ChatRoom;
  onClose: () => void;
  /** Retorna true somente quando a sala foi efetivamente liberada no banco. */
  onRelease: (roomId: string) => Promise<boolean>;
  /** Retorna true somente quando a sala foi efetivamente encerrada no banco. */
  onCloseRoom: (roomId: string) => Promise<boolean>;
}

/**
 * Painel de conversa do operador.
 * Usa senderRole='agent' para autoria correta das mensagens.
 */
export function OperatorChatPanel({
  room: initialRoom,
  onClose,
  onRelease,
  onCloseRoom,
}: OperatorChatPanelProps) {
  const [inputValue, setInputValue] = useState('');
  const [actionPending, setActionPending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sendLockRef = useRef(false);

  const { messages, room, loading, sending, error, sendMessage } =
    useRealtimeChat(initialRoom.id, 'agent');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!inputValue.trim() || sendLockRef.current) return;
    sendLockRef.current = true;
    const content = inputValue;
    setInputValue('');
    try {
      const sent = await sendMessage(content);
      if (!sent) {
        setInputValue(content);
      }
    } finally {
      sendLockRef.current = false;
    }
  };

  // Encerrar/liberar passam exclusivamente pelo callback do pai
  // (repository com escopo de tenant e verificação de linha afetada).
  // O painel só fecha quando a operação confirma sucesso — sem falso sucesso.
  const handleCloseRoom = async () => {
    if (actionPending) return;
    setActionPending(true);
    try {
      const closed = await onCloseRoom(initialRoom.id);
      if (closed) onClose();
    } finally {
      setActionPending(false);
    }
  };

  const handleRelease = async () => {
    if (actionPending) return;
    setActionPending(true);
    try {
      const released = await onRelease(initialRoom.id);
      if (released) onClose();
    } finally {
      setActionPending(false);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'agent':
        return <Headphones className="h-4 w-4" />;
      case 'user':
        return <User className="h-4 w-4" />;
      case 'assistant':
        return <Bot className="h-4 w-4" />;
      default:
        return <Bot className="h-4 w-4" />;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'agent':
        return 'Você (operador)';
      case 'user':
        return 'Visitante';
      case 'assistant':
        return 'IA';
      case 'system':
        return 'Sistema';
      default:
        return role;
    }
  };

  const displayRoom = room ?? initialRoom;

  return (
    <div className="border-border bg-card flex h-full flex-col rounded-2xl border shadow-lg">
      {/* Header */}
      <div className="border-border bg-primary/10 flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="bg-primary text-primary-foreground flex h-9 w-9 items-center justify-center rounded-full">
            <Headphones className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-foreground text-sm font-semibold">
              {displayRoom.subject || 'Atendimento humano'}
            </h3>
            <p className="text-muted-foreground text-xs">
              {displayRoom.status === 'active'
                ? 'Em atendimento'
                : displayRoom.status === 'waiting'
                  ? 'Aguardando'
                  : 'Encerrado'}
              {' • '}
              Visitante {displayRoom.visitorId?.slice(0, 8) ?? 'anônimo'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleRelease()}
            disabled={actionPending}
          >
            {actionPending ? 'Processando...' : 'Liberar'}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => void handleCloseRoom()}
            disabled={actionPending}
          >
            Encerrar
          </Button>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none"
            aria-label="Fechar painel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700"
          >
            {error}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="sm" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-muted-foreground py-8 text-center text-sm">
            <p>Nenhuma mensagem ainda.</p>
            <p className="mt-1 text-xs">
              O visitante receberá sua resposta em tempo real.
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const isAgent = message.role === 'agent';
            const isUser = message.role === 'user';
            return (
              <div
                key={message.id}
                className={cn(
                  'flex gap-2',
                  isAgent ? 'flex-row-reverse' : 'flex-row',
                )}
              >
                {!isAgent && (
                  <div
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                      isUser
                        ? 'bg-muted text-foreground'
                        : 'bg-primary/10 text-primary',
                    )}
                  >
                    {getRoleIcon(message.role)}
                  </div>
                )}
                <div className="max-w-[80%]">
                  <p
                    className={cn(
                      'mb-1 text-xs font-medium',
                      isAgent
                        ? 'text-primary text-right'
                        : 'text-muted-foreground',
                    )}
                  >
                    {getRoleLabel(message.role)}
                  </p>
                  <div
                    className={cn(
                      'rounded-2xl px-4 py-2 text-sm',
                      isAgent
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground',
                    )}
                  >
                    <p>{message.content}</p>
                  </div>
                  <p
                    className={cn(
                      'text-muted-foreground mt-1 text-xs',
                      isAgent ? 'text-right' : 'text-left',
                    )}
                  >
                    {new Date(message.createdAt).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                {isAgent && (
                  <div className="bg-primary text-primary-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                    {getRoleIcon(message.role)}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-border border-t p-3">
        {displayRoom.status === 'closed' && (
          <p
            role="alert"
            className="text-muted-foreground mb-2 flex items-center gap-2 text-xs"
          >
            <AlertCircle className="h-4 w-4" />
            Esta sala foi encerrada. Não é possível enviar mensagens.
          </p>
        )}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleSend()}
            placeholder="Digite sua resposta para o visitante..."
            aria-label="Mensagem para visitante"
            disabled={loading || sending || displayRoom.status === 'closed'}
            className="bg-background border-border focus:border-primary flex-1 rounded-lg border px-3 py-2 text-sm outline-none disabled:opacity-50"
          />
          <Button
            variant="primary"
            size="icon"
            onClick={() => void handleSend()}
            disabled={
              !inputValue.trim() ||
              loading ||
              sending ||
              displayRoom.status === 'closed'
            }
            aria-label="Enviar mensagem"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
