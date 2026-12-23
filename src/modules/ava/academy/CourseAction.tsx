import { useEffect, useRef, useState } from 'react';

// A projection of the server decision. Never use this component as an ACL.
export type AcademyState =
  | 'guide'
  | 'preview'
  | 'signup'
  | 'free'
  | 'buy'
  | 'awaiting_pix'
  | 'checking'
  | 'enrolled'
  | 'in_progress'
  | 'completed'
  | 'expired'
  | 'review'
  | 'suspended'
  | 'unavailable';

const actions = {
  guide: ['Ler guia', 'read'],
  preview: ['Assistir à aula aberta', 'watch'],
  signup: ['Quero só estudar', 'signup'],
  free: ['Matricular-me gratuitamente', 'enroll'],
  buy: ['Pagar com Pix', 'buy'],
  awaiting_pix: ['Ver Pix e copiar código', 'pix'],
  checking: ['Confirmando pagamento…', null],
  enrolled: ['Começar curso', 'study'],
  in_progress: ['Continuar aula', 'study'],
  completed: ['Rever curso', 'study'],
  expired: ['Gerar novo Pix', 'retry'],
  review: ['Consultar atendimento', 'support'],
  suspended: ['Falar com suporte', 'support'],
  unavailable: ['Acesso indisponível', null],
} as const;

export type CourseIntent = Exclude<(typeof actions)[AcademyState][1], null>;

export interface CourseActionProps {
  // Opaque stable key for tenant + session + course + order. Change it on context changes.
  scope: string;
  state: AcademyState;
  onIntent: (action: CourseIntent) => Promise<void>;
  // Must only read the caller's order projection. It never posts a payment or enrollment.
  refresh?: (signal: AbortSignal) => Promise<void>;
}

function ScopedAction({ state, onIntent, refresh }: CourseActionProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [delayed, setDelayed] = useState(false);
  const locked = useRef(false);
  const refreshRef = useRef(refresh);
  const currentRequest = useRef<AbortController | null>(null);
  const loadStatus = async () => {
    if (currentRequest.current) return;
    const ctrl = new AbortController();
    currentRequest.current = ctrl;
    try {
      await refreshRef.current?.(ctrl.signal);
    } finally {
      if (currentRequest.current === ctrl) currentRequest.current = null;
    }
  };
  const waiting = state === 'awaiting_pix' || state === 'checking';
  const canRefresh = !!refresh;
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);
  useEffect(() => {
    setError(false);
  }, [state]);
  useEffect(() => {
    setDelayed(false);
    if (!waiting || !canRefresh) return;
    const ctrl = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let tries = 0;
    const poll = async () => {
      if (ctrl.signal.aborted) return;
      try {
        await loadStatus();
      } catch {
        if (!ctrl.signal.aborted) setDelayed(true);
      }
      if (ctrl.signal.aborted) return;
      tries++;
      if (tries < 12) timer = setTimeout(poll, Math.min(30000, 3000 * tries));
      else setDelayed(true);
    };
    timer = setTimeout(poll, 3000);
    return () => {
      ctrl.abort();
      currentRequest.current?.abort();
      clearTimeout(timer);
    };
  }, [waiting, canRefresh]);
  const [title, intent] = actions[state] ?? actions.unavailable;
  async function run(action: CourseIntent | 'status') {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(false);
    try {
      if (action === 'status') await loadStatus();
      else await onIntent(action);
    } catch {
      setError(true);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3" aria-busy={busy}>
      <button
        type="button"
        className="bg-primary text-primary-foreground rounded-xl px-5 py-3 font-semibold disabled:opacity-70"
        disabled={!intent || busy}
        onClick={() => {
          if (intent) void run(intent);
        }}
      >
        {title}
      </button>
      {waiting && canRefresh && (
        <button
          type="button"
          disabled={busy}
          className="underline underline-offset-4"
          onClick={() => void run('status')}
        >
          Consultar pagamento
        </button>
      )}
      <span role="status" className="text-sm">
        {error
          ? 'Não foi possível concluir. Tente de novo.'
          : waiting && delayed
            ? 'Ainda sem confirmação. Consulte o pagamento antes de tentar de novo.'
            : state === 'awaiting_pix'
              ? 'Aguardando confirmação do Pix.'
              : ''}
      </span>
    </div>
  );
}

export function CourseAction(props: CourseActionProps) {
  return <ScopedAction key={props.scope} {...props} />;
}
