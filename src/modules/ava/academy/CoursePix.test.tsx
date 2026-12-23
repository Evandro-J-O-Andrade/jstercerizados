import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CoursePix } from './CoursePix';

function data() {
  return {
    scope: 'order-123',
    title: 'Curso de teste',
    amountCents: 1999,
    expiresAt: new Date(Date.now() + 10000).toISOString(),
    instructions: {
      ticket: 'https://www.mercadopago.com.br/sandbox/payments/123/ticket',
      copyPaste: 'fixture',
      qrBase64: 'dGVzdA==',
    },
  };
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it('apresenta QR e link externo para o mesmo pedido', () => {
  render(<CoursePix {...data()} />);
  expect(screen.getByRole('img').getAttribute('src')).toBe(
    'data:image/png;base64,dGVzdA==',
  );
  expect(screen.getByRole('link').getAttribute('href')).toBe(
    data().instructions.ticket,
  );
  expect(screen.getByText(/19,99/)).toBeDefined();
});
it('copia somente o código e nunca confirma pagamento', async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<CoursePix {...data()} />);
  await act(async () => {
    fireEvent.click(screen.getByRole('button'));
  });
  expect(writeText).toHaveBeenCalledWith('fixture');
  expect(screen.getByRole('status').textContent).toBe('Código Pix copiado.');
});
it('oculta QR vencido e permite consultar sem nova cobrança', async () => {
  vi.useFakeTimers();
  render(<CoursePix {...data()} />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10001);
  });
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.getByText(/Prazo encerrado/)).toBeDefined();
});
it('não renderiza destino estranho', () => {
  const p = data();
  p.instructions.ticket = 'https://example.invalid/';
  render(<CoursePix {...p} />);
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.getByRole('alert')).toBeDefined();
});
