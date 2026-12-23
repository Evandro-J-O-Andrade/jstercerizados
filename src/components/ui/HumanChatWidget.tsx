import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { sendToN8n } from '@/lib/n8n';
import {
  X,
  Send,
  User,
  Headphones,
  Bot,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  createPublicSupportSession,
  isPublicSupportEnabled,
  listPublicSupportMessages,
  sendPublicSupportMessage,
  type PublicSupportMessage,
  type PublicSupportSession,
} from '@/modules/connect/public-support';

type ChatRole = 'user' | 'assistant' | 'system' | 'agent';

interface Message {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: Date;
}

interface HandoffHistoryItem {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

function toWidgetMessage(message: PublicSupportMessage): Message {
  return {
    id: message.id,
    role: message.senderType,
    content: message.content,
    timestamp: new Date(message.createdAt),
  };
}

function mergePublicMessages(
  current: Message[],
  incoming: PublicSupportMessage[],
): Message[] {
  const remoteMessages = incoming
    .filter((message) => Boolean(message.id))
    .map(toWidgetMessage);
  const remoteIds = new Set(remoteMessages.map((message) => message.id));
  const localOnly = current.filter(
    (message) =>
      message.id === '1' ||
      message.id.startsWith('handoff-') ||
      !remoteIds.has(message.id),
  );
  const seen = new Set<string>();
  return [...localOnly, ...remoteMessages].filter((message) => {
    if (seen.has(message.id)) return false;
    seen.add(message.id);
    return true;
  });
}

export function HumanChatWidget({
  isOpen,
  onOpenChange,
  subject,
  handoffHistory,
}: {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  subject?: string;
  /** Histórico do chat IA para passar ao atendente humano */
  handoffHistory?: HandoffHistoryItem[];
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = isOpen !== undefined;
  const open = isControlled ? isOpen! : internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [session, setSession] = useState<PublicSupportSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'system',
      content: 'Conectando com atendente...',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [connecting, setConnecting] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  // 503 chat_schema_unavailable: nenhuma sala foi criada — nada de prometer
  // fila/atendimento. A interface mostra indisponibilidade e permite retry.
  const [roomUnavailable, setRoomUnavailable] = useState(false);
  const [createAttempt, setCreateAttempt] = useState(0);
  const creatingSessionRef = useRef(false);
  const mountedRef = useRef(false);
  const [handoffCompleted, setHandoffCompleted] = useState(false);
  const sendLockRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const agentJoined = messages.some((message) => message.role === 'agent');

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!open || session) return;

    let active = true;
    if (!isPublicSupportEnabled()) {
      setRoomUnavailable(true);
      setRoomError(null);
      setMessages([]);
      setConnecting(false);
      return () => {
        active = false;
      };
    }

    if (creatingSessionRef.current) {
      return () => {
        active = false;
      };
    }

    const createSession = async () => {
      creatingSessionRef.current = true;
      setConnecting(true);
      setRoomUnavailable(false);
      setRoomError(null);
      setMessageError(null);
      setHandoffError(null);
      setHandoffCompleted(false);

      try {
        const createdSession = await createPublicSupportSession({
          subject: subject || 'Atendimento humano',
        });
        if (!active) return;

        setSession(createdSession);
        setMessages((current) =>
          current.filter((message) => message.id !== '1'),
        );
        setConnecting(false);

        const historyForHandoff =
          handoffHistory?.map((message) => ({
            role: message.role,
            content: message.content,
            timestamp: message.timestamp.toISOString(),
          })) ?? [];

        if (handoffHistory && handoffHistory.length > 0) {
          const historyMessages: Message[] = [
            {
              id: 'handoff-header',
              role: 'system',
              content: '--- Histórico do atendimento anterior ---',
              timestamp: new Date(),
            },
            ...handoffHistory.map((message, index): Message => ({
              id: `handoff-${index}`,
              role: message.role === 'user' ? 'user' : 'assistant',
              content: message.content,
              timestamp: message.timestamp,
            })),
            {
              id: 'handoff-footer',
              role: 'system',
              content: '--- Fim do histórico. Atendente será notificado. ---',
              timestamp: new Date(),
            },
          ];
          setMessages((current) => [...current, ...historyMessages]);
        }

        // O token de visitante permanece em memória e nunca é enviado ao n8n.
        void sendToN8n({
          event: 'human_chat_requested',
          roomId: createdSession.roomId,
          protocol: createdSession.protocol,
          subject: subject || 'Atendimento humano',
          handoffHistory: historyForHandoff,
        })
          .then((handoff) => {
            if (!mountedRef.current) return;
            if (!handoff.ok) setHandoffError(handoff.reason);
            else setHandoffCompleted(true);
          })
          .catch((error: unknown) => {
            if (mountedRef.current) {
              setHandoffError(
                error instanceof Error
                  ? error.message
                  : 'Falha no encaminhamento.',
              );
            }
          });
      } catch (error: unknown) {
        if (active) {
          const message = error instanceof Error ? error.message : '';
          const unavailable = /indisponível|chat_schema_unavailable/i.test(
            message,
          );
          setRoomUnavailable(unavailable);
          setMessages([]);
          setRoomError(
            unavailable
              ? null
              : message || 'Não foi possível conectar ao servidor de chat.',
          );
        }
      } finally {
        creatingSessionRef.current = false;
        if (active) setConnecting(false);
      }
    };

    void createSession();
    return () => {
      active = false;
    };
  }, [open, session, subject, handoffHistory, createAttempt]);

  useEffect(() => {
    if (!open || !session) return;

    let active = true;
    let timeout: number | undefined;
    const pollMessages = async () => {
      try {
        const publicMessages = await listPublicSupportMessages(session);
        if (active) {
          setMessages((current) =>
            mergePublicMessages(current, publicMessages),
          );
          setMessageError(null);
        }
      } catch (error: unknown) {
        if (active) {
          setMessageError(
            error instanceof Error
              ? error.message
              : 'Não foi possível atualizar as mensagens.',
          );
        }
      } finally {
        if (active) {
          setLoadingMessages(false);
          timeout = window.setTimeout(() => void pollMessages(), 3000);
        }
      }
    };

    setLoadingMessages(true);
    void pollMessages();
    return () => {
      active = false;
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, [open, session]);

  const handleRetryCreateRoom = () => {
    if (connecting || creatingSessionRef.current) return;
    setRoomUnavailable(false);
    setRoomError(null);
    setMessageError(null);
    setSession(null);
    setMessages([
      {
        id: '1',
        role: 'system',
        content: 'Conectando com atendente...',
        timestamp: new Date(),
      },
    ]);
    setConnecting(true);
    setCreateAttempt((attempt) => attempt + 1);
  };

  const handleSend = async () => {
    const content = inputValue.trim();
    if (!content || !session || sendLockRef.current || sending) return;
    sendLockRef.current = true;
    setSending(true);
    setMessageError(null);

    try {
      const sentMessage = await sendPublicSupportMessage(session, content);
      setMessages((current) => mergePublicMessages(current, [sentMessage]));
      setInputValue('');
    } catch (error: unknown) {
      setMessageError(
        error instanceof Error ? error.message : 'Mensagem não persistida.',
      );
    } finally {
      setSending(false);
      sendLockRef.current = false;
    }
  };

  const handleClose = useCallback(() => setOpen(false), [setOpen]);

  const getRoleIcon = (role: ChatRole) => {
    switch (role) {
      case 'user':
        return <User className="h-4 w-4" />;
      case 'assistant':
        return <Bot className="h-4 w-4" />;
      case 'agent':
        return <Headphones className="h-4 w-4" />;
      default:
        return null;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        handleClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, handleClose]);

  const chatPanelRef = useFocusTrap(open);

  return (
    <div className="fixed right-4 bottom-[calc(6rem+env(safe-area-inset-bottom)-10px)] z-50 sm:right-6 sm:bottom-16">
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overlay-backdrop fixed inset-0 z-40"
              onClick={handleClose}
              aria-hidden="true"
            />
            <motion.div
              id="human-chat-panel"
              ref={chatPanelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="human-chat-title"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="overlay-panel relative z-50 mb-3 flex w-[calc(100vw-2rem)] max-w-[360px] flex-col sm:mb-3"
            >
              <div className="bg-background border-border flex h-[60vh] max-h-[500px] flex-col overflow-hidden rounded-2xl border shadow-2xl">
                <div className="bg-primary/10 border-border/50 flex items-center justify-between border-b px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary text-primary-foreground flex h-8 w-8 items-center justify-center rounded-full">
                      <Headphones className="h-4 w-4" />
                    </div>
                    <div>
                      <h3
                        id="human-chat-title"
                        className="text-foreground text-sm font-semibold"
                      >
                        Atendimento Humano
                      </h3>
                      <div className="text-muted-foreground flex items-center gap-1 text-xs">
                        {connecting ? (
                          <>
                            <LoadingSpinner size="sm" className="h-3 w-3" />
                            Conectando...
                          </>
                        ) : loadingMessages && messages.length === 0 ? (
                          <>
                            <LoadingSpinner size="sm" className="h-3 w-3" />
                            Carregando...
                          </>
                        ) : roomUnavailable ? (
                          <>
                            <AlertCircle className="h-3 w-3 text-rose-600" />
                            Indisponível no momento
                          </>
                        ) : agentJoined ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Em atendimento
                          </>
                        ) : handoffCompleted ? (
                          <>
                            <Clock className="h-3 w-3 text-amber-600" />
                            Encaminhado — aguardando atendente
                          </>
                        ) : handoffError ? (
                          <>
                            <AlertCircle className="h-3 w-3 text-rose-600" />
                            Falha no encaminhamento
                          </>
                        ) : (
                          <>
                            <Clock className="text-muted-foreground h-3 w-3" />
                            Aguardando atendente
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={handleClose}
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none"
                    aria-label="Fechar chat"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="scrollbar-hide flex-1 space-y-4 overflow-y-auto p-4">
                  {roomUnavailable && (
                    <div
                      role="alert"
                      className="space-y-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700"
                    >
                      <p>
                        O atendimento humano está temporariamente indisponível.
                        Nenhuma conversa foi iniciada — tente novamente em
                        instantes.
                      </p>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handleRetryCreateRoom}
                          disabled={connecting}
                          className="font-semibold text-rose-700 underline underline-offset-2 disabled:opacity-50"
                        >
                          Tentar novamente
                        </button>
                        <a
                          href="/contato"
                          className="font-semibold underline underline-offset-2"
                        >
                          Usar o formulário de contato
                        </a>
                      </div>
                    </div>
                  )}
                  {roomError && (
                    <div
                      role="alert"
                      className="flex items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700"
                    >
                      <p>{roomError}</p>
                      <button
                        type="button"
                        onClick={handleRetryCreateRoom}
                        disabled={connecting}
                        className="shrink-0 font-semibold underline underline-offset-2 disabled:opacity-50"
                      >
                        Tentar novamente
                      </button>
                    </div>
                  )}
                  {messageError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700"
                    >
                      {messageError}
                    </p>
                  )}
                  {handoffError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700"
                    >
                      Não foi possível confirmar o encaminhamento:{' '}
                      {handoffError}
                    </p>
                  )}
                  {connecting || (loadingMessages && messages.length === 0) ? (
                    <div className="flex items-center justify-center py-8">
                      <LoadingSpinner size="sm" />
                    </div>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={cn(
                          'flex gap-2',
                          message.role === 'user'
                            ? 'flex-row-reverse'
                            : 'flex-row',
                        )}
                      >
                        {message.role !== 'user' && (
                          <div className="bg-primary/10 text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                            {getRoleIcon(message.role)}
                          </div>
                        )}
                        <div
                          className={cn(
                            'max-w-[80%] rounded-2xl px-4 py-2 text-sm',
                            message.role === 'user'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-foreground',
                          )}
                        >
                          <p>{message.content}</p>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="border-border/50 border-t p-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="Mensagem para atendente..."
                      aria-label="Mensagem para atendimento humano"
                      disabled={
                        connecting ||
                        !session ||
                        sending ||
                        roomUnavailable ||
                        Boolean(roomError)
                      }
                      className="bg-background border-border focus:border-primary flex-1 rounded-lg border px-3 py-2 text-sm outline-none disabled:opacity-50"
                    />
                    <Button
                      variant="primary"
                      size="icon"
                      onClick={handleSend}
                      disabled={
                        !inputValue.trim() ||
                        connecting ||
                        !session ||
                        sending ||
                        roomUnavailable ||
                        Boolean(roomError)
                      }
                      aria-label="Enviar mensagem"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {!isControlled && (
        <motion.button
          onClick={() => setOpen(!open)}
          className={cn(
            'shadow-glow-lg bg-primary text-primary-foreground relative z-50 flex items-center gap-2 rounded-full px-4 py-3 transition-colors',
          )}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          aria-label={open ? 'Fechar chat humano' : 'Abrir atendimento humano'}
          aria-expanded={open}
          aria-controls="human-chat-panel"
        >
          {open ? (
            <X className="h-5 w-5" />
          ) : (
            <>
              <Headphones className="h-5 w-5" />
              <span className="hidden text-sm font-medium sm:inline">
                Fale com atendente
              </span>
            </>
          )}
        </motion.button>
      )}
    </div>
  );
}
