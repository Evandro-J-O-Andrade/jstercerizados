import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { IntroProvider, useIntro } from '@/contexts/IntroContext';
import { InactivityShowcase } from '@/components/sections/InactivityShowcase';

// O cinema real usa framer-motion/animações; aqui só interessa QUANDO ele monta.
vi.mock('@/components/sections/CinematicShowcase', () => ({
  CinematicShowcase: ({ onFinish }: { onFinish?: () => void }) => (
    <div data-testid="cinema">
      <button type="button" onClick={onFinish}>
        concluir
      </button>
    </div>
  ),
}));

/** Sonda que expõe o estado do provider para asserções. */
function IntroProbe() {
  const { introComplete, setIntroComplete } = useIntro();
  return (
    <div>
      <span data-testid="intro-complete">{String(introComplete)}</span>
      <button type="button" onClick={() => setIntroComplete(true)}>
        concluir
      </button>
    </div>
  );
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
}

const IDLE_3MIN = 3 * 60 * 1000;

describe('IntroContext — baseline sem bloqueio por sessionStorage', () => {
  it('nasce com a abertura pendente (introComplete = false)', () => {
    render(
      <IntroProvider>
        <IntroProbe />
      </IntroProvider>,
    );
    expect(screen.getByTestId('intro-complete').textContent).toBe('false');
  });

  it('não lê nem grava sessionStorage/localStorage', () => {
    const sessionGet = vi.spyOn(window.sessionStorage, 'getItem');
    const sessionSet = vi.spyOn(window.sessionStorage, 'setItem');
    const localGet = vi.spyOn(window.localStorage, 'getItem');
    const localSet = vi.spyOn(window.localStorage, 'setItem');

    render(
      <IntroProvider>
        <IntroProbe />
      </IntroProvider>,
    );
    act(() => {
      screen.getByRole('button', { name: 'concluir' }).click();
    });

    expect(sessionGet).not.toHaveBeenCalled();
    expect(sessionSet).not.toHaveBeenCalled();
    expect(localGet).not.toHaveBeenCalled();
    expect(localSet).not.toHaveBeenCalled();

    vi.restoreAllMocks();
  });
});

describe('InactivityShowcase — 3 min de inatividade real', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility('visible');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('não exibe nada antes dos 3 minutos', () => {
    render(<InactivityShowcase />);
    expect(screen.queryByTestId('cinema')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(IDLE_3MIN - 1000);
    });
    expect(screen.queryByTestId('cinema')).toBeNull();
  });

  it('exibe a abertura após 3 minutos parado', () => {
    render(<InactivityShowcase />);
    act(() => {
      vi.advanceTimersByTime(IDLE_3MIN);
    });
    expect(screen.getByTestId('cinema')).not.toBeNull();
  });

  it('não reexibe em loop sem nova atividade real', () => {
    render(<InactivityShowcase />);
    act(() => {
      vi.advanceTimersByTime(IDLE_3MIN);
    });
    act(() => {
      screen.getByRole('button', { name: 'concluir' }).click();
    });
    expect(screen.queryByTestId('cinema')).toBeNull();

    // Mais 10 minutos de inatividade contínua não podem reabrir a abertura.
    act(() => {
      vi.advanceTimersByTime(IDLE_3MIN * 3);
    });
    expect(screen.queryByTestId('cinema')).toBeNull();
  });

  it('rearma depois de nova atividade real do usuário', () => {
    render(<InactivityShowcase />);
    act(() => {
      vi.advanceTimersByTime(IDLE_3MIN);
    });
    act(() => {
      screen.getByRole('button', { name: 'concluir' }).click();
    });

    act(() => {
      window.dispatchEvent(new Event('pointermove'));
    });
    act(() => {
      vi.advanceTimersByTime(IDLE_3MIN);
    });
    expect(screen.getByTestId('cinema')).not.toBeNull();
  });

  it('nunca aciona com a aba oculta', () => {
    setVisibility('hidden');
    render(<InactivityShowcase />);
    act(() => {
      vi.advanceTimersByTime(IDLE_3MIN * 4);
    });
    expect(screen.queryByTestId('cinema')).toBeNull();
  });
});