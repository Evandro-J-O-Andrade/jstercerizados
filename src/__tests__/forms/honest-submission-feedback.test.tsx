/**
 * Regressão de honestidade dos formulários públicos.
 *
 * CONTEXTO: /contato, /fornecedores e /parceiros gravavam em `localStorage` e
 * exibiam "Mensagem Enviada!"/"Cadastro Enviado!"; o formulário de candidatura
 * fazia um `fetch(HEAD, no-cors)` cuja resposta é sempre opaca e confirmava uma
 * candidatura inexistente. Estes testes fixam o contrato correto: nenhum estado
 * pode afirmar envio sem confirmação real do servidor.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';

global.IntersectionObserver = class {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  root = null;
  rootMargin = '';
  thresholds: number[] = [];
} as unknown as typeof IntersectionObserver;

global.ResizeObserver = class {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
} as unknown as typeof ResizeObserver;

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
});

vi.mock('@/lib/supabase', () => ({ getSupabaseClient: vi.fn(() => null) }));

vi.mock('@/components/ui/SafeImage', () => ({
  SafeImage: ({ alt }: { alt: string }) => <img alt={alt} src="" />,
}));

import { SubmissionUnavailableNotice } from '@/components/forms/SubmissionUnavailableNotice';
import { SubmissionPreparedNotice } from '@/components/forms/SubmissionPreparedNotice';
import { ServiceRequestForm } from '@/components/forms/ServiceRequestForm';
import { JobApplicationForm } from '@/components/forms/JobApplicationForm';
import Contato from '@/pages/Contato';
import Fornecedores from '@/pages/Fornecedores';
import Parceiros from '@/pages/Parceiros';

function renderPage(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('Aviso de envio indisponível', () => {
  it('afirma explicitamente que nada foi enviado', () => {
    renderPage(
      <SubmissionUnavailableNotice contexto="Sua mensagem" onRetry={vi.fn()} />,
    );

    expect(screen.getByText(/não foi enviado/i)).toBeTruthy();
    expect(screen.getByText(/Não foi possível enviar agora/i)).toBeTruthy();
    // Canais reais continuam disponíveis.
    expect(screen.getByText(/Falar no WhatsApp/i)).toBeTruthy();
    expect(screen.getByText(/Enviar e-mail/i)).toBeTruthy();
  });

  it('permite voltar ao formulário', () => {
    const onRetry = vi.fn();
    renderPage(
      <SubmissionUnavailableNotice contexto="Seu cadastro" onRetry={onRetry} />,
    );
    fireEvent.click(screen.getByText(/Voltar ao formulário/i));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('Aviso de mensagem preparada', () => {
  it('diferencia abrir a conversa de enviar de fato', () => {
    const onRetry = vi.fn();
    renderPage(
      <SubmissionPreparedNotice contexto="sua mensagem" onRetry={onRetry} />,
    );

    expect(screen.getByText(/Mensagem preparada/i)).toBeTruthy();
    expect(screen.getByText(/Envie a mensagem no aplicativo/i)).toBeTruthy();
    // Não pode prometer recebimento nem dizer que houve falha.
    expect(screen.queryByText(/recebemos|não foi possível enviar/i)).toBeNull();

    fireEvent.click(screen.getByText(/Voltar ao formulário/i));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('ServiceRequestForm (solicitação de serviço)', () => {
  // Campos obrigatórios do schema: name, email, phone, city e service.
  const preencher = () => {
    fireEvent.change(screen.getByLabelText(/nome completo/i), {
      target: { value: 'Ana Souza' },
    });
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/telefone/i), {
      target: { value: '11999998888' },
    });
    fireEvent.change(screen.getByLabelText(/cidade/i), {
      target: { value: 'Santos' },
    });
    fireEvent.change(screen.getByLabelText(/^servi/i), {
      target: { value: 'recrutamento-selecao' },
    });
  };

  it('não afirma "Solicitação enviada!" e deixa claro que o envio depende do WhatsApp', async () => {
    const abertura = vi.fn();
    vi.spyOn(window, 'open').mockImplementation(abertura);

    renderPage(<ServiceRequestForm />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: /solicitar/i }));

    await waitFor(() =>
      expect(screen.getByText(/Mensagem preparada/i)).toBeTruthy(),
    );
    expect(screen.queryByText(/Solicitação enviada!/i)).toBeNull();
    expect(abertura).toHaveBeenCalledTimes(1);
  });
});

describe('JobApplicationForm (candidatura)', () => {
  const job = {
    id: 'vaga-1',
    title: 'Operador de Empresa',
    city: 'Santos',
    state: 'SP',
  };

  it('não confirma candidatura inexistente', async () => {
    vi.spyOn(window, 'open').mockImplementation(vi.fn());

    renderPage(<JobApplicationForm job={job} />);

    fireEvent.change(screen.getByLabelText(/nome completo/i), {
      target: { value: 'Ana Souza' },
    });
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/telefone/i), {
      target: { value: '11999998888' },
    });
    fireEvent.change(screen.getByLabelText(/^cidade/i), {
      target: { value: 'Santos' },
    });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /autorizo o tratamento/i }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: /continuar no whatsapp/i }),
    );

    await waitFor(() =>
      expect(screen.getByText(/Mensagem preparada/i)).toBeTruthy(),
    );
    expect(screen.queryByText(/Candidatura enviada!/i)).toBeNull();
    // O texto diferencia "abrir a conversa" de "enviar de fato".
    expect(screen.getByText(/Envie a mensagem no aplicativo/i)).toBeTruthy();
  });
});

describe('Páginas públicas sem backend de envio', () => {
  // Os campos de /contato são controlados pelo React (value tracker): apenas
  // digitação real dispara o onChange. `fireEvent.change` não atualiza o
  // react-hook-form aqui, e o teste falharia por um motivo que não existe
  // para o usuário.
  it('Contato abre o WhatsApp e não exibe sucesso inexistente', async () => {
    const user = userEvent.setup();
    const abertura = vi.fn();
    vi.spyOn(window, 'open').mockImplementation(abertura);

    renderPage(<Contato />);
    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza');
    await user.type(screen.getByLabelText(/empresa/i), 'ACME Ltda');
    await user.type(screen.getByLabelText(/e-mail/i), 'ana@example.com');
    await user.type(screen.getByLabelText(/telefone/i), '11999998888');
    await user.type(screen.getByLabelText(/assunto/i), 'Orçamento');
    await user.type(screen.getByLabelText(/mensagem/i), 'Quero um orçamento.');
    await user.click(
      screen.getByRole('button', { name: /enviar e abrir whatsapp/i }),
    );

    // O botão promete abrir o WhatsApp: ele precisa realmente abrir.
    expect(abertura).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.getByText(/Mensagem preparada/i)).toBeTruthy(),
    );
    expect(screen.queryByText(/Mensagem Enviada!/i)).toBeNull();
    // E não diz "Não foi possível enviar", porque a conversa foi aberta.
    expect(screen.queryByText(/Não foi possível enviar agora/i)).toBeNull();
  });

  it('Fornecedores não exibe "Cadastro Enviado!"', () => {
    renderPage(<Fornecedores />);
    expect(screen.queryByText(/Cadastro Enviado!/i)).toBeNull();
  });

  it('Parceiros prepara uma conversa real sem afirmar cadastro persistido', async () => {
    const abertura = vi.fn();
    vi.spyOn(window, 'open').mockImplementation(abertura);

    renderPage(<Parceiros />);
    fireEvent.change(screen.getByLabelText(/empresa/i), {
      target: { value: 'Empresa Exemplo Ltda' },
    });
    fireEvent.change(screen.getByLabelText(/cnpj/i), {
      target: { value: '12.345.678/0001-90' },
    });
    fireEvent.change(screen.getByLabelText(/responsável/i), {
      target: { value: 'Ana Souza' },
    });
    fireEvent.change(screen.getByLabelText(/telefone/i), {
      target: { value: '11999998888' },
    });
    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/área de atuação/i), {
      target: { value: 'Tecnologia' },
    });
    fireEvent.change(screen.getByLabelText(/cidade/i), {
      target: { value: 'Poá' },
    });
    fireEvent.change(screen.getByLabelText(/estado/i), {
      target: { value: 'SP' },
    });
    fireEvent.change(screen.getByLabelText(/documentação/i), {
      target: { value: 'contrato-social' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /enviar cadastro e abrir whatsapp/i }),
    );

    await waitFor(() => expect(abertura).toHaveBeenCalledTimes(1));
    expect(screen.getByText(/Mensagem preparada/i)).toBeTruthy();
    expect(screen.queryByText(/Cadastro Enviado!/i)).toBeNull();
  });
});
