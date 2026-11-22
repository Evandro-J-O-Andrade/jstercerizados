import { useState, useEffect, useCallback, useRef } from 'react';
import { CinematicShowcase } from './CinematicShowcase';

/**
 * Limiar de inatividade real que dispara a abertura institucional novamente.
 * Registrado em `docs/00-VISAO-GERAL.md`, seção 7.
 */
const IDLE_THRESHOLD = 3 * 60 * 1000;

const IDLE_EVENTS = [
  'pointermove',
  'pointerdown',
  'keydown',
  'scroll',
  'touchstart',
] as const;

/**
 * Reexibe a abertura cinematográfica após 3 minutos de inatividade real.
 *
 * Garantias (baseline original):
 *  - só conta inatividade com a aba visível: com a aba oculta o cronômetro é
 *    cancelado e a abertura nunca aparece em segundo plano;
 *  - sem loop nem repetição contínua: depois de exibir uma vez, o cronômetro só
 *    é rearmado quando há **nova atividade real** do usuário;
 *  - não reinicia a abertura de entrada nem altera o cinema de entrada.
 */
export function InactivityShowcase({
  enabled = true,
  onActiveChange,
}: {
  /**
   * Enquanto `false`, o cronômetro de inatividade não é armado. O App usa isso
   * para impedir duas instâncias do cinema simultâneas: a abertura de entrada
   * (7 s) tem prioridade sobre a reexibição por inatividade.
   */
  enabled?: boolean;
  /**
   * Notifica o App para tornar o conteúdo de fundo inacessível (inert) enquanto
   * a reexibição por inatividade está na tela — mesma paridade do cinema de
   * entrada, evitando que Tab alcance a página por baixo.
   */
  onActiveChange?: (active: boolean) => void;
} = {}) {
  const [triggered, setTriggered] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Fica `true` entre a exibição por inatividade e a próxima atividade real,
  // impedindo que o mesmo período de inatividade reexiba a abertura em loop.
  const needsActivityToRearm = useRef(false);

  const clearIdleTimer = useCallback(() => {
    if (idleTimer.current) {
      clearTimeout(idleTimer.current);
      idleTimer.current = null;
    }
  }, []);

  const armIdleTimer = useCallback(() => {
    clearIdleTimer();
    if (
      typeof document !== 'undefined' &&
      document.visibilityState === 'hidden'
    ) {
      return;
    }
    idleTimer.current = setTimeout(() => {
      needsActivityToRearm.current = true;
      setTriggered(true);
    }, IDLE_THRESHOLD);
  }, [clearIdleTimer]);

  const handleFinish = useCallback(() => {
    setTriggered(false);
  }, []);

  useEffect(() => {
    onActiveChange?.(triggered);
  }, [triggered, onActiveChange]);

  useEffect(() => {
    if (triggered) {
      // Enquanto a abertura está na tela, nenhum cronômetro de inatividade existe.
      clearIdleTimer();
      return;
    }

    if (!enabled) {
      // A abertura de entrada está ativa: não arma inatividade por baixo dela.
      clearIdleTimer();
      return;
    }

    const handleActivity = () => {
      needsActivityToRearm.current = false;
      armIdleTimer();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        clearIdleTimer();
        return;
      }
      // Ao voltar para a aba, só arma se já houve atividade após a última exibição.
      if (!needsActivityToRearm.current) armIdleTimer();
    };

    IDLE_EVENTS.forEach((event) =>
      window.addEventListener(event, handleActivity, { passive: true }),
    );
    document.addEventListener('visibilitychange', handleVisibilityChange);
    handleVisibilityChange();

    return () => {
      clearIdleTimer();
      IDLE_EVENTS.forEach((event) =>
        window.removeEventListener(event, handleActivity),
      );
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange,
      );
    };
  }, [triggered, enabled, armIdleTimer, clearIdleTimer]);

  if (!triggered) return null;

  return <CinematicShowcase onFinish={handleFinish} />;
}