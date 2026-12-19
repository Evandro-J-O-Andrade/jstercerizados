import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Headphones, Send, X } from 'lucide-react';
import {
  createPublicSupportSession,
  isPublicSupportEnabled,
  listPublicSupportMessages,
  sendPublicSupportMessage,
  type PublicSupportMessage,
  type PublicSupportSession,
} from './public-support';

export function PublicSupportWidget({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [session, setSession] = useState<PublicSupportSession | null>(null);
  const [messages, setMessages] = useState<PublicSupportMessage[]>([]);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [email, setEmail] = useState('');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return undefined;
    const refresh = () =>
      void listPublicSupportMessages(session)
        .then(setMessages)
        .catch((cause: unknown) =>
          setError(
            cause instanceof Error ? cause.message : 'Histórico indisponível.',
          ),
        );
    refresh();
    const interval = window.setInterval(refresh, 5000);
    return () => window.clearInterval(interval);
  }, [session]);

  if (!isPublicSupportEnabled() || !isOpen) return null;

  async function startSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !subject.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const next = await createPublicSupportSession({ name, subject, email });
      setSession(next);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível iniciar o atendimento.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !draft.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const message = await sendPublicSupportMessage(session, draft);
      setMessages((current) => [...current, message]);
      setDraft('');
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível enviar a mensagem.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="border-border bg-card fixed right-4 bottom-24 z-[90] w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border shadow-2xl"
      aria-label="Atendimento público J&S"
    >
      <header className="bg-primary text-primary-foreground flex items-center justify-between px-4 py-3">
        <span className="flex items-center gap-2 font-semibold">
          <Headphones className="h-4 w-4" aria-hidden="true" /> Atendimento J&S
        </span>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Fechar atendimento"
        >
          <X className="h-4 w-4" />
        </button>
      </header>
      {!session ? (
        <form onSubmit={startSession} className="space-y-3 p-4">
          <p className="text-muted-foreground text-sm">
            Fale com a J&S sem criar uma conta.
          </p>
          <input
            aria-label="Nome"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Seu nome"
            className="border-border bg-background w-full rounded-lg border px-3 py-2 text-sm"
          />
          <input
            aria-label="Assunto"
            required
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Assunto"
            className="border-border bg-background w-full rounded-lg border px-3 py-2 text-sm"
          />
          <input
            aria-label="E-mail (opcional)"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="E-mail (opcional)"
            className="border-border bg-background w-full rounded-lg border px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-primary text-primary-foreground w-full rounded-lg px-3 py-2 text-sm disabled:opacity-50"
          >
            {loading ? 'Conectando…' : 'Iniciar atendimento'}
          </button>
        </form>
      ) : (
        <>
          <div
            className="max-h-72 space-y-2 overflow-y-auto p-4"
            aria-live="polite"
          >
            <p className="text-muted-foreground text-xs">
              Protocolo: {session.protocol}
            </p>
            {messages.map((message) => (
              <p
                key={message.id}
                className="bg-muted rounded-lg px-3 py-2 text-sm"
              >
                {message.content}
              </p>
            ))}
            {messages.length === 0 && (
              <p className="text-muted-foreground text-sm">
                Aguardando sua mensagem.
              </p>
            )}
          </div>
          <form
            onSubmit={sendMessage}
            className="border-border flex gap-2 border-t p-3"
          >
            <textarea
              aria-label="Mensagem"
              required
              rows={2}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              className="border-border bg-background min-w-0 flex-1 resize-none rounded-lg border px-2 py-2 text-sm"
              placeholder="Digite sua mensagem"
            />
            <button
              type="submit"
              disabled={loading || !draft.trim()}
              aria-label="Enviar mensagem"
              className="bg-primary text-primary-foreground self-end rounded-lg p-2 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </>
      )}
      {error && (
        <p role="alert" className="text-destructive px-4 pb-3 text-xs">
          {error}
        </p>
      )}
    </section>
  );
}
