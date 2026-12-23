import { useRef, useState } from 'react';
export type StudyIntent = 'sign_in' | 'register_student' | 'continue_as_member';

interface StudyEntryProps {
  title: string;
  identity: 'loading' | 'anonymous' | 'verified';
  // Keep this step independent of candidate registration. The host owns all Auth UI.
  onContinue: (intent: StudyIntent) => Promise<void>;
}

export function StudyEntry({ title, identity, onContinue }: StudyEntryProps) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const locked = useRef(false);
  async function run(intent: StudyIntent) {
    if (locked.current || identity === 'loading') return;
    locked.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await onContinue(intent);
    } catch {
      setFailed(true);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return (
    <section
      aria-label="Acesso ao curso"
      aria-busy={busy || identity === 'loading'}
      className="border-border bg-card text-card-foreground space-y-4 rounded-2xl border p-5 sm:p-7"
    >
      <p className="text-sm font-semibold">J&S Empregos · Cursos</p>
      <h2 className="text-2xl font-bold text-balance">{title}</h2>
      <p>
        Você pode estudar sem enviar currículo ou se candidatar a uma vaga. Se
        já tem uma conta na J&S, use a mesma.
      </p>
      {identity === 'loading' ? (
        <p role="status">Conferindo seu acesso…</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {identity === 'anonymous' ? (
            <>
              <button
                type="button"
                disabled={busy}
                className="bg-primary text-primary-foreground rounded-xl px-5 py-3 font-semibold"
                onClick={() => void run('register_student')}
              >
                Quero só estudar
              </button>
              <button
                type="button"
                disabled={busy}
                className="border-border rounded-xl border px-5 py-3 font-semibold"
                onClick={() => void run('sign_in')}
              >
                Já tenho conta
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              className="bg-primary text-primary-foreground rounded-xl px-5 py-3 font-semibold"
              onClick={() => void run('continue_as_member')}
            >
              Continuar com minha conta
            </button>
          )}
        </div>
      )}
      <p className="text-muted-foreground text-sm">
        Esta etapa é gratuita. Se o curso for pago, você verá o valor antes de
        gerar o Pix.
      </p>
      {failed && (
        <p role="alert">
          Não foi possível continuar. Confira sua conexão e tente de novo.
        </p>
      )}
    </section>
  );
}
