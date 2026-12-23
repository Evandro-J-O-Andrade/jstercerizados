import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { CourseAction, type AcademyState } from './CourseAction';
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
describe('Jornada acadêmica', () => {
  const cases: [AcademyState, string, string][] = [
    ['signup', 'Quero só estudar', 'signup'],
    ['free', 'Matricular-me gratuitamente', 'enroll'],
    ['guide', 'Ler guia', 'read'],
    ['preview', 'Assistir à aula aberta', 'watch'],
    ['buy', 'Pagar com Pix', 'buy'],
    ['awaiting_pix', 'Ver Pix e copiar código', 'pix'],
    ['expired', 'Gerar novo Pix', 'retry'],
    ['enrolled', 'Começar curso', 'study'],
    ['in_progress', 'Continuar aula', 'study'],
    ['completed', 'Rever curso', 'study'],
    ['suspended', 'Falar com suporte', 'support'],
    ['review', 'Consultar atendimento', 'support'],
  ];
  it.each(cases)(
    '%s emite apenas a intenção indicada',
    async (state, label, intent) => {
      const onIntent = vi.fn(async () => {});
      render(<CourseAction scope="x" state={state} onIntent={onIntent} />);
      const button = screen.getByRole('button', { name: label });
      expect(button.getAttribute('type')).toBe('button');
      await act(async () => {
        fireEvent.click(button);
        fireEvent.click(button);
      });
      expect(onIntent.mock.calls).toEqual([[intent]]);
    },
  );
  it('espera a resposta do servidor, reage sem reload e cancela a consulta', async () => {
    vi.useFakeTimers();
    const onIntent = vi.fn(async () => {});
    const refresh = vi.fn(
      async (_signal: AbortSignal) =>
        new Promise<void>((resolve) => {
          _signal.addEventListener('abort', () => resolve(), { once: true });
        }),
    );
    const view = render(
      <CourseAction
        scope="x"
        state="checking"
        onIntent={onIntent}
        refresh={refresh}
      />,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(refresh.mock.calls).toHaveLength(1);
    expect(onIntent).not.toHaveBeenCalled();
    expect(screen.queryByText('Começar curso')).toBeNull();
    view.rerender(
      <CourseAction
        scope="x"
        state="enrolled"
        onIntent={onIntent}
        refresh={refresh}
      />,
    );
    expect(refresh.mock.calls[0][0].aborted).toBe(true);
    expect(screen.getByRole('button', { name: 'Começar curso' })).toBeDefined();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000);
    });
    expect(refresh.mock.calls).toHaveLength(1);
  });
  it('não confirma pagamento por erro e abandona a sessão anterior', async () => {
    vi.useFakeTimers();
    const refresh = vi.fn(async (_signal: AbortSignal) => {
      throw new Error('PII');
    });
    const onIntent = vi.fn(async () => {});
    const v = render(
      <CourseAction
        scope="x"
        state="awaiting_pix"
        onIntent={onIntent}
        refresh={refresh}
      />,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(screen.getByRole('status').textContent).toContain(
      'Ainda sem confirmação',
    );
    expect(screen.queryByText(/PII/)).toBeNull();
    v.rerender(
      <CourseAction
        scope="y"
        state="unavailable"
        onIntent={onIntent}
        refresh={refresh}
      />,
    );
    expect(screen.getByRole('button').hasAttribute('disabled')).toBe(true);
  });
});
