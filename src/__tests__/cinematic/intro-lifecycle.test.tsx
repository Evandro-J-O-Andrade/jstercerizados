import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter, Link, Route, Routes } from 'react-router-dom';
import { IntroProvider, useIntro } from '@/contexts/IntroContext';
import { shouldShowCinema } from '@/components/sections/cinema-gate';

/**
 * Regressão do defeito "cinema → página → cinema".
 *
 * O overlay era derivado do pathname corrente: um redirect para `/auth/welcome`
 * (que estava na lista de exceção `/auth/*`) desmontava o cinema antes do fim e a
 * navegação seguinte o remontava do zero. Agora a decisão pertence ao ciclo de
 * vida do documento, tomada no `IntroProvider` a partir da rota de ENTRADA.
 */
function CinemaProbe() {
  const { introComplete, setIntroComplete } = useIntro();
  return (
    <div>
      <span data-testid="cinema">{String(!introComplete)}</span>
      <button type="button" onClick={() => setIntroComplete(true)}>
        concluir
      </button>
      <Link to="/auth/welcome">ir para welcome</Link>
      <Link to="/dashboard/rh/colaboradores">ir para dashboard</Link>
    </div>
  );
}

function renderComRota(inicial: string) {
  return render(
    <MemoryRouter initialEntries={[inicial]}>
      <IntroProvider>
        <Routes>
          <Route path="*" element={<CinemaProbe />} />
        </Routes>
      </IntroProvider>
    </MemoryRouter>,
  );
}

const rotaDeEntradaOriginal = window.location.pathname;

afterEach(() => {
  window.history.pushState({}, '', rotaDeEntradaOriginal || '/');
});

describe('ciclo de vida do cinema — uma única abertura por documento', () => {
  it('mantém o cinema ativo ao navegar para a Welcome (sem desmontar)', () => {
    renderComRota('/dashboard');
    expect(screen.getByTestId('cinema').textContent).toBe('true');

    act(() => {
      screen.getByText('ir para welcome').click();
    });

    // O overlay continua de pé: é o mesmo carregamento do documento.
    expect(screen.getByTestId('cinema').textContent).toBe('true');
  });

  it('mantém o cinema ativo ao navegar para outra área privada', () => {
    renderComRota('/dashboard');
    act(() => {
      screen.getByText('ir para dashboard').click();
    });
    expect(screen.getByTestId('cinema').textContent).toBe('true');
  });

  it('termina uma única vez e não volta na mesma navegação', () => {
    renderComRota('/dashboard');
    act(() => {
      screen.getByRole('button', { name: 'concluir' }).click();
    });
    expect(screen.getByTestId('cinema').textContent).toBe('false');

    act(() => {
      screen.getByText('ir para welcome').click();
    });
    expect(screen.getByTestId('cinema').textContent).toBe('false');
  });

  it('entrada por /auth/welcome EXIBE cinema (não é mais exceção)', () => {
    window.history.pushState({}, '', '/auth/welcome');
    renderComRota('/auth/welcome');
    expect(screen.getByTestId('cinema').textContent).toBe('true');
  });

  it('entrada por /auth/callback dispensa o cinema no primeiro estado', () => {
    window.history.pushState({}, '', '/auth/callback');
    renderComRota('/auth/callback');
    expect(screen.getByTestId('cinema').textContent).toBe('false');
  });

  it('gate: /auth/welcome e /auth/terms não desligam o cinema', () => {
    expect(
      shouldShowCinema({ pathname: '/auth/welcome', introComplete: false }),
    ).toBe(true);
    expect(
      shouldShowCinema({ pathname: '/auth/terms', introComplete: false }),
    ).toBe(true);
  });
});