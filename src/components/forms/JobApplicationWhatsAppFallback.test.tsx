import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { JobApplicationWhatsAppFallback } from './JobApplicationWhatsAppFallback';

function renderFallback() {
  return render(
    <MemoryRouter>
      <JobApplicationWhatsAppFallback
        jobTitle="Auxiliar de Laminação"
        city="Poá"
        state="SP"
        slug="auxiliar-de-laminacao-poa-2026-11"
      />
    </MemoryRouter>,
  );
}

describe('JobApplicationWhatsAppFallback', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mantém o formulário completo disponível para visitante', () => {
    renderFallback();

    expect(screen.getByLabelText(/nome completo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/telefone.*whatsapp/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/cidade.*uf/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/tipo de contrato/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/experiência profissional/i),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/autorizo o uso dos meus dados/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /enviar apresentação e anexar currículo no whatsapp/i,
      }),
    ).toBeInTheDocument();
  });

  it('só abre o WhatsApp após validar os dados e o consentimento', async () => {
    const open = vi.fn();
    Object.defineProperty(window, 'open', {
      configurable: true,
      writable: true,
      value: open,
    });
    renderFallback();

    fireEvent.click(
      screen.getByRole('button', {
        name: /enviar apresentação e anexar currículo no whatsapp/i,
      }),
    );
    expect(open).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/nome completo/i), {
      target: { value: 'Ana Souza' },
    });
    fireEvent.change(screen.getByLabelText(/^e-mail/i), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/telefone.*whatsapp/i), {
      target: { value: '(11) 99999-0000' },
    });
    fireEvent.change(screen.getByLabelText(/cidade.*uf/i), {
      target: { value: 'Poá/SP' },
    });
    fireEvent.change(screen.getByLabelText(/tipo de contrato/i), {
      target: { value: 'clt' },
    });
    fireEvent.change(screen.getByLabelText(/experiência profissional/i), {
      target: { value: 'Dois anos em produção' },
    });
    fireEvent.click(screen.getByLabelText(/autorizo o uso dos meus dados/i));
    fireEvent.click(
      screen.getByRole('button', {
        name: /enviar apresentação e anexar currículo no whatsapp/i,
      }),
    );

    await waitFor(() => expect(open).toHaveBeenCalledOnce());
    const url = String(open.mock.calls[0]?.[0]);
    expect(url).toContain('https://wa.me/5511968380592');
    expect(decodeURIComponent(url)).toContain('Ana Souza');
    expect(decodeURIComponent(url)).toContain('ana@example.com');
    expect(decodeURIComponent(url)).toContain('Auxiliar de Laminação');
    expect(decodeURIComponent(url)).toContain(
      '/vagas/auxiliar-de-laminacao-poa-2026-11',
    );
  });
});
