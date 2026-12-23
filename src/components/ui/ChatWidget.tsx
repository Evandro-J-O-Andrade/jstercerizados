import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { X, Send, User, ChevronRight, Bot } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils';
import { sendChatRequest } from '@/lib/chat-client';
import { CHAT_MAX_MESSAGE_LENGTH } from '@/types/chat';

type ChatRole = 'user' | 'assistant' | 'system';

interface Message {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: Date;
  options?: GuidedOption[];
  retryable?: boolean;
}

interface GuidedOption {
  label: string;
  value: string;
  href?: string;
}

// Decisão de produto: atendimento humano acontece dentro do próprio chatbot,
// na sala acompanhada pelo operador na célula de suporte — não via /contato.
const humanSupportOption: GuidedOption = {
  label: 'Falar com atendimento humano',
  value: 'human_support',
};

const initialOptions: GuidedOption[] = [
  { label: 'Sou candidato', value: 'candidate' },
  { label: 'Sou empresa', value: 'company' },
  { label: 'Quero saber sobre uma vaga', value: 'job_info' },
  { label: 'Quero contratar profissionais', value: 'hire' },
  humanSupportOption,
];

const candidateOptions: GuidedOption[] = [
  { label: 'Como cadastro meu currículo?', value: 'how_to_register' },
  { label: 'Como funciona o processo seletivo?', value: 'how_selection_works' },
  { label: 'Onde vejo as vagas?', value: 'where_to_see_jobs' },
  humanSupportOption,
];

const companyOptions: GuidedOption[] = [
  { label: 'Como minha empresa pode contratar?', value: 'how_to_hire' },
  { label: 'Quais são os serviços de RH?', value: 'rh_services' },
  { label: 'Solicitar orçamento', value: 'request_quote' },
  humanSupportOption,
];

export interface HandoffHistoryItem {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function ChatWidget({
  isOpen,
  onOpenChange,
  onRequestHuman,
}: {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Abre o HumanChatWidget na mesma sala acompanhada pelo operador. */
  onRequestHuman?: (history: HandoffHistoryItem[]) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Olá! Como podemos ajudar?',
      timestamp: new Date(),
      options: initialOptions,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const nextMessageId = useRef(2);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const requestHumanHandoff = (history: Message[] = messages) => {
    const handoffHistory = history
      .filter(
        (message): message is Message & { role: 'user' | 'assistant' } =>
          !message.retryable &&
          (message.role === 'user' || message.role === 'assistant'),
      )
      .map(({ role, content, timestamp }) => ({ role, content, timestamp }));

    onRequestHuman?.(handoffHistory);
  };

  const requestReply = async (history: Message[]) => {
    setIsTyping(true);
    const assistantMessage: Message = {
      id: String(nextMessageId.current++),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      options: initialOptions,
    };

    try {
      const result = await sendChatRequest(
        history
          .filter((message) => !message.retryable)
          .map(({ role, content }) => ({ role, content })),
      );
      const reply = result.reply?.trim();
      if (!result.ok || !reply) throw new Error('Chat reply unavailable');

      if (result.route === 'human') {
        // A IA não confirma atendimento: transfere para o chat humano na
        // mesma sala que o operador acompanha. A confirmação vem da
        // criação da sala no HumanChatWidget — a fase da IA nunca promete
        // operador acionado nem fila iniciada.
        requestHumanHandoff(history);
        assistantMessage.content = onRequestHuman
          ? 'Conectando você ao atendimento humano dentro deste chat.'
          : 'Não foi possível abrir o atendimento humano agora. Tente novamente.';
        assistantMessage.options = [
          { label: 'Voltar ao menu principal', value: 'back_to_menu' },
        ];
      } else {
        assistantMessage.content = reply;
        assistantMessage.options = [
          ...(result.actions ?? []).map(({ href, label }, index) => ({
            href,
            label,
            value: `action-${index}`,
          })),
          ...initialOptions,
        ];
      }
    } catch {
      assistantMessage.content =
        'Não consegui responder agora. Tente novamente ou escolha uma das opções abaixo.';
      assistantMessage.retryable = true;
    } finally {
      setMessages((prev) => [...prev, assistantMessage]);
      setIsTyping(false);
    }
  };

  const sendQuestion = (content: string) => {
    const userMessage: Message = {
      id: String(nextMessageId.current++),
      role: 'user',
      content,
      timestamp: new Date(),
    };
    const history = [...messages, userMessage];
    setMessages(history);
    void requestReply(history);
  };

  const retryLastQuestion = () => {
    if (isTyping || !messages[messages.length - 1]?.retryable) return;
    const history = messages.slice(0, -1);
    setMessages(history);
    void requestReply(history);
  };

  // Mapeia todos os valores para seus rótulos legíveis
  const allOptions = [
    ...initialOptions,
    ...candidateOptions,
    ...companyOptions,
  ];
  const getOptionLabel = (value: string) =>
    allOptions.find((o) => o.value === value)?.label ?? value;

  // Respostas determinísticas para o fluxo guiado (não dependem da IA)
  const guidedReplies: Record<
    string,
    { content: string; options?: Message['options'] }
  > = {
    candidate: {
      content:
        'Na área de candidato, você pode cadastrar seu currículo, acompanhar suas oportunidades e consultar vagas disponíveis.',
      options: candidateOptions.concat({
        label: 'Voltar ao menu',
        value: 'back_to_menu',
      }),
    },
    company: {
      content:
        'Na área de empresas, você pode conhecer nossos serviços, solicitar um orçamento e falar com a equipe comercial.',
      options: companyOptions.concat({
        label: 'Voltar ao menu',
        value: 'back_to_menu',
      }),
    },
    how_to_register: {
      content:
        'Para cadastrar seu currículo, você pode:\n\n' +
        '1. **Criar minha conta** — acesso completo à área do candidato\n' +
        '2. **Já tenho conta** — fazer login e atualizar o currículo\n\n' +
        'Depois do cadastro, você acompanha vagas e candidaturas.',
      options: [
        {
          label: 'Criar minha conta / cadastrar currículo',
          value: 'goto_register',
          href: '/cadastro/candidato',
        },
        {
          label: 'Já tenho conta — fazer login',
          value: 'goto_login',
          href: '/entrar/candidato',
        },
        {
          label: 'Consultar vagas disponíveis',
          value: 'goto_jobs',
          href: '/vagas',
        },
        { label: 'Voltar ao menu principal', value: 'back_to_menu' },
        humanSupportOption,
      ],
    },
    how_selection_works: {
      content:
        'Nosso processo seletivo:\n\n' +
        '1. Cadastre seu currículo na área do candidato\n' +
        '2. Escolha suas áreas de interesse\n' +
        '3. Nossa equipe analisa compatibilidade com as vagas\n' +
        '4. Se houver match, entramos em contato\n\n' +
        'Você pode acompanhar tudo pela sua área.',
      options: [
        { label: 'Cadastrar currículo', value: 'goto_register' },
        { label: 'Ver vagas disponíveis', value: 'goto_jobs' },
        { label: 'Voltar ao menu', value: 'back_to_menu' },
        humanSupportOption,
      ],
    },
    where_to_see_jobs: {
      content:
        'Todas as vagas estão na página **Vagas** do site.\n\n' +
        'Lá você pode filtrar por área, localidade e tipo de contratação, e se candidatar diretamente.',
      options: [
        { label: 'Ir para Vagas', value: 'goto_jobs', href: '/vagas' },
        { label: 'Cadastrar currículo', value: 'goto_register' },
        { label: 'Voltar ao menu', value: 'back_to_menu' },
        humanSupportOption,
      ],
    },
    how_to_hire: {
      content:
        'Para contratar profissionais:\n\n' +
        '1. Solicite orçamento pelo WhatsApp ou formulário "Divulgar Vaga"\n' +
        '2. Nossa equipe comercial entra em contato em até 24h\n' +
        '3. Definimos o perfil e iniciamos a busca',
      options: [
        { label: 'Solicitar orçamento', value: 'goto_quote' },
        { label: 'Divulgar vaga', value: 'goto_post_job' },
        { label: 'Ver serviços de RH', value: 'goto_rh_services' },
        { label: 'Voltar ao menu', value: 'back_to_menu' },
        humanSupportOption,
      ],
    },
    rh_services: {
      content:
        'Oferecemos:\n\n' +
        '• Recrutamento e seleção\n' +
        '• Mão de obra temporária e efetiva\n' +
        '• Assessoria em RH\n' +
        '• Terceirização e facilities\n\n' +
        'Quer detalhes de algum serviço específico?',
      options: [
        { label: 'Solicitar orçamento', value: 'goto_quote' },
        { label: 'Ver todos os serviços', value: 'goto_services' },
        { label: 'Voltar ao menu', value: 'back_to_menu' },
        humanSupportOption,
      ],
    },
    request_quote: {
      content:
        'Você pode solicitar orçamento:\n\n' +
        '• Pelo WhatsApp (botão abaixo)\n' +
        '• Pelo formulário de contato\n\n' +
        'Informe o serviço desejado e nossa equipe comercial enviará a proposta.',
      options: [
        { label: 'Abrir WhatsApp', value: 'goto_whatsapp' },
        { label: 'Formulário de contato', value: 'goto_contact' },
        { label: 'Voltar ao menu', value: 'back_to_menu' },
        humanSupportOption,
      ],
    },
    job_info: {
      content:
        'Para detalhes de uma vaga específica, acesse a página **Vagas** e clique na oportunidade desejada. Lá você vê descrição, requisitos, benefícios e pode se candidatar.',
      options: [
        { label: 'Ir para Vagas', value: 'goto_jobs' },
        { label: 'Cadastrar currículo', value: 'goto_register' },
        { label: 'Voltar ao menu', value: 'back_to_menu' },
        humanSupportOption,
      ],
    },
    hire: {
      content:
        'Para contratar, solicite orçamento pelo WhatsApp ou formulário "Divulgar Vaga". Nossa equipe entrará em contato em até 24 horas.',
      options: [
        { label: 'Solicitar orçamento', value: 'goto_quote' },
        { label: 'Divulgar vaga', value: 'goto_post_job' },
        { label: 'Voltar ao menu', value: 'back_to_menu' },
        humanSupportOption,
      ],
    },
  };

  const handleOptionClick = (value: string) => {
    if (isTyping) return;

    if (value === 'human_support') {
      requestHumanHandoff();
      return;
    }

    // Ações de navegação direta (não usam IA)
    const navigationActions: Record<string, () => void> = {
      goto_register: () => (window.location.href = '/cadastro/candidato'),
      goto_login: () => (window.location.href = '/entrar/candidato'),
      goto_jobs: () => (window.location.href = '/vagas'),
      goto_quote: () => (window.location.href = '/empresas/divulgar-vaga'),
      goto_post_job: () => (window.location.href = '/empresas/divulgar-vaga'),
      goto_rh_services: () => (window.location.href = '/servicos'),
      goto_services: () => (window.location.href = '/servicos'),
      goto_whatsapp: () => {
        window.open(
          'https://wa.me/5511968380592',
          '_blank',
          'noopener,noreferrer',
        );
      },
      goto_contact: () => (window.location.href = '/contato'),
      back_to_menu: () => {
        // Reseta para o menu inicial
        setMessages([
          {
            id: '1',
            role: 'assistant',
            content: 'Olá! Como podemos ajudar?',
            timestamp: new Date(),
            options: initialOptions,
          },
        ]);
      },
    };

    if (navigationActions[value]) {
      navigationActions[value]();
      return;
    }

    // Resposta guiada determinística (sem IA)
    const guided = guidedReplies[value];
    if (guided) {
      const userMessage: Message = {
        id: String(nextMessageId.current++),
        role: 'user',
        content: getOptionLabel(value),
        timestamp: new Date(),
      };

      const assistantMessage: Message = {
        id: String(nextMessageId.current++),
        role: 'assistant',
        content: guided.content,
        timestamp: new Date(),
        options: guided.options,
      };

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      return;
    }

    // Fallback: opção não mapeada → usa IA para perguntas livres
    sendQuestion(getOptionLabel(value));
  };

  const handleSend = () => {
    if (!inputValue.trim() || isTyping) return;

    if (inputValue.length > CHAT_MAX_MESSAGE_LENGTH) {
      setInputError(true);
      return;
    }

    sendQuestion(inputValue);
    setInputValue('');
    setInputError(false);
  };

  const getRoleIcon = (role: ChatRole) => {
    switch (role) {
      case 'user':
        return <User className="h-4 w-4" />;
      case 'assistant':
        return <Bot className="h-4 w-4" />;
      case 'system':
        return <Bot className="h-4 w-4" />;
      default:
        return null;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, setOpen]);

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
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              id="chat-panel"
              ref={chatPanelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="chat-title"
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
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <h3
                        id="chat-title"
                        className="text-foreground text-sm font-semibold"
                      >
                        Assistente J&S
                      </h3>
                      <p className="text-muted-foreground text-xs">
                        Assistente IA • Online
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setOpen(false)}
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none"
                    aria-label="Fechar chat"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="scrollbar-hide flex-1 space-y-4 overflow-y-auto p-4">
                  {messages.map((message, messageIndex) => (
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
                        <p
                          role={
                            message.retryable &&
                            messageIndex === messages.length - 1
                              ? 'alert'
                              : undefined
                          }
                        >
                          {message.content}
                        </p>
                        {message.options &&
                          messageIndex === messages.length - 1 && (
                            <div className="mt-3 space-y-2">
                              {message.retryable && (
                                <button
                                  type="button"
                                  onClick={retryLastQuestion}
                                  className="bg-background hover:bg-primary/10 w-full rounded-lg px-3 py-2 text-left text-xs transition-colors"
                                >
                                  Tentar novamente
                                </button>
                              )}
                              {message.options?.map((option) =>
                                option.href ? (
                                  <a
                                    key={option.value}
                                    href={option.href}
                                    className="bg-background hover:bg-primary/10 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors"
                                  >
                                    <span>{option.label}</span>
                                    <ChevronRight className="text-muted-foreground h-3 w-3" />
                                  </a>
                                ) : (
                                  <button
                                    key={option.value}
                                    onClick={() =>
                                      handleOptionClick(option.value)
                                    }
                                    className="bg-background hover:bg-primary/10 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors"
                                    aria-label={option.label}
                                  >
                                    <span>{option.label}</span>
                                    <ChevronRight className="text-muted-foreground h-3 w-3" />
                                  </button>
                                ),
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                  ))}

                  {isTyping && (
                    <div className="flex items-center gap-2">
                      <div className="bg-primary/10 text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div className="bg-muted rounded-2xl px-4 py-2">
                        <div className="flex gap-1">
                          <span className="bg-foreground/20 h-2 w-2 animate-bounce rounded-full [animation-delay:-0.3s]" />
                          <span className="bg-foreground/20 h-2 w-2 animate-bounce rounded-full [animation-delay:-0.15s]" />
                          <span className="bg-foreground/20 h-2 w-2 animate-bounce rounded-full" />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="border-border/50 border-t p-3">
                  <button
                    type="button"
                    onClick={() => requestHumanHandoff()}
                    className="text-primary mb-2 inline-block text-xs font-semibold"
                  >
                    Falar com atendente humano
                  </button>
                  {inputError && (
                    <p
                      id="chat-input-error"
                      role="alert"
                      className="text-destructive mb-2 text-xs"
                    >
                      Reduza sua mensagem para até{' '}
                      {CHAT_MAX_MESSAGE_LENGTH.toLocaleString('pt-BR')}{' '}
                      caracteres.
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => {
                        setInputValue(e.target.value);
                        if (e.target.value.length <= CHAT_MAX_MESSAGE_LENGTH)
                          setInputError(false);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="Digite sua mensagem..."
                      aria-label="Mensagem para assistente virtual"
                      aria-invalid={inputError}
                      aria-describedby={
                        inputError ? 'chat-input-error' : undefined
                      }
                      className="bg-background border-border focus:border-primary flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
                    />
                    <Button
                      variant="primary"
                      size="icon"
                      onClick={handleSend}
                      disabled={!inputValue.trim() || isTyping}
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

      <motion.button
        onClick={() => setOpen(!open)}
        className={cn(
          'shadow-glow-lg bg-primary text-primary-foreground relative z-50 flex items-center gap-2 rounded-full px-4 py-3 transition-colors',
          open ? 'rounded-full' : 'rounded-full',
        )}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label={open ? 'Fechar chat' : 'Abrir assistente J&S'}
        aria-expanded={open}
        aria-controls="chat-panel"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <>
            <Bot className="h-5 w-5" />
            <span className="hidden text-sm font-medium sm:inline">
              Assistente J&S
            </span>
          </>
        )}
      </motion.button>
    </div>
  );
}
