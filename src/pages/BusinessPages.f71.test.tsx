import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Empresas from './Empresas';
import Clientes from './Clientes';

const fixtures = vi.hoisted(() => ({
  refetch: vi.fn(),
  publicClients: vi.fn(),
  publicCompanies: vi.fn(),
}));

vi.mock('@/hooks/usePublicCompanies', () => ({
  usePublicClients: fixtures.publicClients,
}));
vi.mock('@/hooks/useCompanies', () => ({
  useCompaniesByType: fixtures.publicCompanies,
}));
vi.mock('@/components/ui/SEO', () => ({ SEO: () => null }));
vi.mock('@/config', () => ({
  COMPANY: { name: 'J&S Empregos LTDA', whatsapp: '0000' },
  WHATSAPP_MESSAGES: { comercial: 'Contato comercial' },
  getWhatsAppUrl: () => 'https://example.test/comercial',
}));
vi.mock('@/components/ui/SafeImage', () => ({
  SafeImage: ({ src, alt }: { src: string; alt: string }) => (
    <img src={src} alt={alt} />
  ),
}));
vi.mock('@/components/sections/ClientCard', () => ({
  ClientCard: ({ client }: { client: { name: string } }) => (
    <article>
      <h3>{client.name}</h3>
    </article>
  ),
}));

function publicRow(overrides: Record<string, unknown> = {}) {
  return {
    company_id: 'client-1',
    company_name: 'Empresa de teste',
    logo_url: null,
    image_url: '/images/test/client-photo.webp',
    website: 'https://example.test',
    description: 'Descrição de teste',
    relationship_metadata: {},
    socials: null,
    ...overrides,
  };
}

function renderPage(page: 'empresas' | 'clientes') {
  return render(
    <MemoryRouter>
      {page === 'empresas' ? <Empresas /> : <Clientes />}
    </MemoryRouter>,
  );
}

beforeEach(() => {
  fixtures.refetch.mockReset();
  fixtures.publicClients.mockReturnValue({
    clients: [],
    isLoading: false,
    error: null,
    refetch: fixtures.refetch,
  });
  fixtures.publicCompanies.mockReturnValue({
    companies: [],
    isLoading: false,
    error: null,
    refetch: fixtures.refetch,
  });
});
afterEach(cleanup);

describe('F7.1 empresas e clientes', () => {
  it('preserva H1 e links comerciais canônicos em Empresas', () => {
    renderPage('empresas');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('link', { name: 'Divulgar vaga' }).getAttribute('href'),
    ).toBe('/empresas/divulgar-vaga');
    expect(
      screen
        .getByRole('link', { name: 'Conhecer todos os serviços' })
        .getAttribute('href'),
    ).toBe('/servicos');
    expect(
      screen
        .getByRole('link', { name: 'Explorar conteúdos' })
        .getAttribute('href'),
    ).toBe('/empresas/conteudos');
    expect(
      screen
        .getByRole('link', { name: 'Quero ser fornecedor' })
        .getAttribute('href'),
    ).toBe('/fornecedores');
  });

  it('não descarta cliente publicado sem logo', () => {
    fixtures.publicClients.mockReturnValue({
      clients: [{ id: 'test-id', name: 'Cliente sem logo', logo: null }],
      isLoading: false,
      error: null,
      refetch: fixtures.refetch,
    });
    renderPage('empresas');
    expect(
      screen.getByRole('heading', { name: 'Cliente sem logo' }),
    ).toBeTruthy();
  });

  it('renderiza foto pública mesmo sem logo', () => {
    fixtures.publicCompanies.mockReturnValue({
      companies: [publicRow()],
      isLoading: false,
      error: null,
      refetch: fixtures.refetch,
    });
    renderPage('clientes');
    const client = screen
      .getByRole('heading', { name: 'Empresa de teste' })
      .closest('article')!;
    expect(
      within(client)
        .getByRole('img', { name: 'Imagem de Empresa de teste' })
        .getAttribute('src'),
    ).toBe('/images/test/client-photo.webp');
    expect(within(client).queryAllByRole('button')).toHaveLength(0);
  });

  it('preserva o nome e o logo quando uma imagem falha e não entra em loop', () => {
    fixtures.publicCompanies.mockReturnValue({
      companies: [publicRow({ logo_url: '/images/test/logo.webp' })],
      isLoading: false,
      error: null,
      refetch: fixtures.refetch,
    });
    renderPage('clientes');
    const client = screen
      .getByRole('heading', { name: 'Empresa de teste' })
      .closest('article')!;
    fireEvent.error(
      within(client).getByRole('img', { name: 'Imagem de Empresa de teste' }),
    );
    const logo = within(client).getByRole('img', {
      name: 'Logo de Empresa de teste',
    });
    expect(logo.getAttribute('src')).toBe('/images/test/logo.webp');
    fireEvent.error(logo);
    expect(within(client).queryByRole('img')).toBeNull();
    expect(
      within(client).getByRole('heading', { name: 'Empresa de teste' }),
    ).toBeTruthy();
  });

  it('mantém cabeçalho e CTA quando o banco retorna erro', () => {
    fixtures.publicCompanies.mockReturnValue({
      companies: [],
      isLoading: false,
      error: 'Falha simulada de teste',
      refetch: fixtures.refetch,
    });
    renderPage('clientes');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Conhecer nossas soluções' }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(fixtures.refetch).toHaveBeenCalledOnce();
  });

  it('não cria cliente fictício para preencher uma lista vazia', () => {
    renderPage('clientes');
    expect(screen.getByRole('status').textContent).toContain(
      'Nenhum cliente publicado',
    );
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });
});
