import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { StudyEntry } from './StudyEntry';

afterEach(cleanup);
it('a identidade em carregamento não mostra compra nem cadastro', () => {
  render(<StudyEntry title="Teste" identity="loading" onContinue={vi.fn()} />);
  expect(screen.queryByRole('button')).toBeNull();
});
it('quem só quer estudar não precisa preencher currículo ou dados de recrutamento', () => {
  const fn = vi.fn(() => new Promise<void>(() => {}));
  const { container } = render(
    <StudyEntry title="Teste" identity="anonymous" onContinue={fn} />,
  );
  expect(container.querySelector('input,textarea,form')).toBeNull();
  const btn = screen.getByRole('button', { name: 'Quero só estudar' });
  fireEvent.click(btn);
  fireEvent.click(btn);
  expect(fn).toHaveBeenCalledExactlyOnceWith('register_student');
});
it('uma conta existente continua na autenticação habitual', () => {
  const fn = vi.fn(() => new Promise<void>(() => {}));
  render(<StudyEntry title="Teste" identity="anonymous" onContinue={fn} />);
  fireEvent.click(screen.getByRole('button', { name: 'Já tenho conta' }));
  expect(fn).toHaveBeenCalledExactlyOnceWith('sign_in');
});
it('uma pessoa autenticada não abre uma segunda conta nem paga ao continuar', () => {
  const fn = vi.fn(() => new Promise<void>(() => {}));
  render(<StudyEntry title="Teste" identity="verified" onContinue={fn} />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button'));
  expect(fn).toHaveBeenCalledExactlyOnceWith('continue_as_member');
});
it('falha de cadastro mantém o erro técnico fora da tela e permite tentar novamente', async () => {
  render(
    <StudyEntry
      title="Teste"
      identity="anonymous"
      onContinue={async () => {
        throw new Error('internal');
      }}
    />,
  );
  const btn = screen.getByRole('button', {
    name: 'Quero só estudar',
  }) as HTMLButtonElement;
  fireEvent.click(btn);
  expect((await screen.findByRole('alert')).textContent).not.toContain(
    'internal',
  );
  expect(btn.disabled).toBe(false);
});
