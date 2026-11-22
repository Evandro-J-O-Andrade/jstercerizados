/**
 * Portal /vagas — contrato de UI.
 *
 * Fixa o que o portal promete: busca real por cargo/cidade, cards com CTA para
 * a vaga, estado vazio distinto de erro e nenhuma vaga inventada quando a
 * consulta falha.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Vaga } from '@/types/common';

vi.mock('@/hooks/useJobs', () => ({
  usePublicJobsAsVagas: vi.fn(),
}));

import { usePublicJobsAsVagas } from '@/hooks/useJobs';
import Vagas from '@/pages/Vagas';

const mockUsePublicJobsAsVagas = vi.mocked(usePublicJobsAsVagas);

const vagaBase = {
  status: 'ATIVA' as const,
  data_publicacao: '2026-11-10T10:00:00Z',
  slug: 'auxiliar-de-laminacao-poa',
  cidade: 'Poá',
  estado: 'SP',
};

const jobs: Vaga[] = [
  {
    ...vagaBase,
    id: '1',
    titulo: 'Auxiliar de Laminação',
    empresa: undefined,
    descricao: 'Vaga na indústria com jornada de segunda a sexta.',
    salarioMin: 2100,
    salarioTexto: 'R$ 2.100,00',
    tipoContrato: 'CLT',
    modalidade: 'PRESENCIAL',
  },
  {
    ...vagaBase,
    id: '2',
    slug: 'motorista-entregador',
    titulo: 'Motorista Entregador',
    empresa: 'Transportes Exemplo',
    cidade: 'Guarulhos',
    tipoContrato: 'CLT',
    modalidade: 'PRESENCIAL',
    descricao: 'Entregas regionais com veículo da empresa.',
  },
];

function renderPortal() {
  return render(
    <MemoryRouter>
      <Vagas />
    </MemoryRouter>,
  );
}

function resultsText(): string {
  return document.querySelector('.jse-vp__results-bar')?.textContent ?? '';
}

beforeEach(() => {
  vi.clearAllMocks();
  mockUsePublicJobsAsVagas.mockReturnValue({
    jobs,
    isLoading: false,
    error: null,
    source: 'db',
    refetch: vi.fn(),
  });
});

describe('Portal /vagas', () => {
  it('lista oportunidades publicadas e destaca as primeiras', () => {
    renderPortal();

    expect(
      screen.getAllByRole('heading', { name: /Auxiliar de Laminação/i }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('heading', { name: /Motorista Entregador/i }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole('heading', { name: /Vagas em destaque/i }),
    ).toBeTruthy();
    expect(resultsText()).toContain('2 oportunidades encontradas');
  });

  it('filtra por cargo digitado na busca', () => {
    renderPortal();

    fireEvent.change(
      screen.getByLabelText(/Cargo, palavra-chave ou empresa/i),
      { target: { value: 'motorista' } },
    );

    expect(
      screen.queryByRole('heading', { name: /Auxiliar de Laminação/i }),
    ).toBeNull();
    expect(
      screen.getByRole('heading', { name: /Motorista Entregador/i }),
    ).toBeTruthy();
    expect(resultsText()).toContain('1 oportunidade encontrada');
  });

  it('filtra por categoria profissional derivada do título', () => {
    renderPortal();

    fireEvent.click(
      screen.getByRole('button', { name: /Indústria e produção/i }),
    );

    expect(resultsText()).toContain('1 oportunidade encontrada');
    expect(
      screen.getByRole('heading', { name: /Auxiliar de Laminação/i }),
    ).toBeTruthy();
  });

  it('cada card aponta para a mini landing e para a âncora de candidatura', () => {
    renderPortal();

    const detalhes = screen.getAllByRole('link', { name: /Ver oportunidade/i });
    const candidatura = screen.getAllByRole('link', {
      name: /Candidatar-se/i,
    });

    expect(detalhes[0].getAttribute('href')).toBe(
      '/vagas/auxiliar-de-laminacao-poa',
    );
    expect(candidatura[0].getAttribute('href')).toBe(
      '/vagas/auxiliar-de-laminacao-poa#candidatura',
    );
  });

  it('mostra salário único sem faixa duplicada quando piso e teto são iguais', () => {
    renderPortal();

    const card = [...document.querySelectorAll('.jse-vp__card')].find((el) =>
      /Auxiliar de Laminação/.test(el.textContent ?? ''),
    );
    const text = (card?.textContent ?? '').replace(/\s+/g, ' ');

    // `toLocaleString('pt-BR', { style: 'currency' })` usa espaço não separável.
    expect(text).toMatch(/R\$ 2\.100/);
    expect(text).not.toMatch(/R\$ 2\.100 [–-] R\$ 2\.100/);
  });

  it('o hero do portal exibe o banner institucional do pacote visual', () => {
    renderPortal();

    const hero = document.querySelector('.jse-vp__hero-media img');
    expect(hero).not.toBeNull();
    expect(hero?.getAttribute('src')).toBe(
      '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp',
    );
  });

  it('cards usam a fotografia da área profissional do pacote', () => {
    // Vaga com empregador identificado: a confidencialidade não se aplica, então
    // o card exibe a fotografia editorial da categoria.
    mockUsePublicJobsAsVagas.mockReturnValue({
      jobs: [{ ...jobs[0], empresa: 'Abarca Móveis' }],
      isLoading: false,
      error: null,
      source: 'db',
      refetch: vi.fn(),
    });

    renderPortal();

    const img = document.querySelector('.jse-vp__card img');
    expect(img?.getAttribute('src')).toBe(
      '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
    );
    expect(img?.getAttribute('alt')).toBeTruthy();
  });

  it('sidebar aponta para divulgação de vaga, cursos e redes oficiais', () => {
    renderPortal();

    const aside = document.querySelector('.jse-vp__aside');
    const hrefs = [...(aside?.querySelectorAll('a') ?? [])].map((a) =>
      a.getAttribute('href'),
    );

    expect(hrefs).toContain('/empresas/divulgar-vaga');
    expect(hrefs).toContain('/cursos');
    expect(hrefs).toContain('https://www.instagram.com/jsempregos_/');
    expect(hrefs).toContain('https://linkedin.com/company/jsempregos');
  });

  it('mostra estado vazio quando nenhum filtro encontra vaga', () => {
    renderPortal();

    fireEvent.change(
      screen.getByLabelText(/Cargo, palavra-chave ou empresa/i),
      { target: { value: 'astronauta' } },
    );

    expect(
      screen.getByRole('heading', { name: /Nenhuma vaga com esses filtros/i }),
    ).toBeTruthy();
  });

  it('não simula vagas quando a consulta falha', () => {
    mockUsePublicJobsAsVagas.mockReturnValue({
      jobs: [],
      isLoading: false,
      error: 'Falha de rede',
      source: 'none',
      refetch: vi.fn(),
    });

    renderPortal();

    expect(screen.getByText(/Erro ao carregar vagas/i)).toBeTruthy();
    expect(
      screen.queryByRole('heading', { name: /Auxiliar de Laminação/i }),
    ).toBeNull();
  });
});
