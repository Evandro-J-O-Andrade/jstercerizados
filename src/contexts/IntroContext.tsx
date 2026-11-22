import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { shouldShowCinema } from '@/components/sections/cinema-gate';

/**
 * Estado da abertura cinematográfica da sessão de navegação.
 *
 * REGRA: a abertura acontece **sempre** que o documento é carregado — inclusive
 * em F5 — e **não** usa `sessionStorage`/`localStorage` para bloqueá-la.
 *
 * A decisão é tomada UMA vez, no carregamento do documento, a partir da rota de
 * ENTRADA (`window.location.pathname`): é o ciclo de vida do documento que manda,
 * não o ciclo das rotas. Assim:
 *  - cada novo carregamento cria um provider novo → a abertura aparece;
 *  - a navegação interna da SPA NÃO remonta o provider → o cinema não reinicia;
 *  - um redirect (ex.: `/dashboard` → `/auth/welcome`) NÃO desmonta nem reinicia
 *    a animação, porque o overlay deixa de depender do pathname corrente;
 *  - entrada por `/auth/callback` dispensa a introdução já no primeiro estado.
 */
interface IntroContextValue {
  introComplete: boolean;
  setIntroComplete: (value: boolean) => void;
}

const IntroContext = createContext<IntroContextValue | null>(null);

/** Rota de entrada do documento; `null` quando não há `window` (SSR/teste). */
function rotaDeEntrada(): string | null {
  if (typeof window === 'undefined') return null;
  return window.location.pathname;
}

export function IntroProvider({ children }: { children: ReactNode }) {
  // `introComplete = true` significa "sem cinema neste carregamento".
  const [introComplete, setIntroComplete] = useState<boolean>(() => {
    const entrada = rotaDeEntrada();
    if (entrada === null) return false;
    return !shouldShowCinema({ pathname: entrada, introComplete: false });
  });

  return (
    <IntroContext.Provider value={{ introComplete, setIntroComplete }}>
      {children}
    </IntroContext.Provider>
  );
}

export function useIntro() {
  const context = useContext(IntroContext);
  if (!context) {
    throw new Error('useIntro must be used within IntroProvider');
  }
  return context;
}