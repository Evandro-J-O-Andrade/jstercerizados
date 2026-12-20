import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/useServices', () => ({
  usePublicServiceBySlug: vi.fn(),
  usePublicServices: vi.fn(),
}));
vi.mock('@/hooks/useJobs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/useJobs')>();
  return { ...actual, usePublicJobs: vi.fn() };
});
vi.mock('@/repositories/service-areas.repository', () => ({
  RegionalViewUnavailableError: class RegionalViewUnavailableError extends Error {},
  serviceAreasRepository: {
    findPublishedByServiceAndRegion: vi.fn(),
    findPublicCoverage: vi.fn(),
  },
}));
vi.mock('@/components/sections/GoogleReputation', () => ({
  default: () => (
    <section aria-label="Reputação oficial da empresa">
      Perfil oficial no Google
    </section>
  ),
}));

import { usePublicServiceBySlug, usePublicServices } from '@/hooks/useServices';
import { usePublicJobs } from '@/hooks/useJobs';
import { serviceAreasRepository } from '@/repositories/service-areas.repository';
import { canonicalizePublicJobSlug } from '@/utils/job-slug-alias';
import ServicoRegional from './ServicoRegional';

const mockUsePublicServiceBySlug = vi.mocked(usePublicServiceBySlug);
const mockUsePublicServices = vi.mocked(usePublicServices);
const mockUsePublicJobs = vi.mocked(usePublicJobs);
const mockFindPublishedByServiceAndRegion = vi.mocked(
  serviceAreasRepository.findPublishedByServiceAndRegion,
);
const mockFindPublicCoverage = vi.mocked(
  serviceAreasRepository.findPublicCoverage,
);

const currentService = {
  id: 'service-assessoria-rh',
  slug: 'assessoria-rh',
  title: 'Assessoria em RH',
  description:
    'Assessoria em recursos humanos conforme o escopo publicado para empresas.',
  shortDescription: 'Gestão de pessoas e consultoria estratégica.',
  benefits: ['Acompanhamento de processos de RH'],
  image: '/images/servicos/assessoria-rh.png',
  heroImage: '/images/servicos/assessoria-rh.png',
  icon: 'users',
  category: 'rh',
};
const relatedService = {
  id: 'service-facilities',
  slug: 'facilities',
  title: 'Facilities',
  description: 'Facilities conforme ao serviço publicado.',
  shortDescription: 'Soluções de apoio e gestão operacional.',
  benefits: [],
  image: '/images/servicos/facilities/facilities-real.webp',
  icon: 'building',
  category: 'facilities',
};

const currentArea = {
  id: 'area-assessoria-poa',
  municipalityId: 'municipality-poa',
  city: 'Poá',
  uf: 'SP',
  slug: 'poa',
  isHeadquarters: true,
  serviceId: 'service-assessoria-rh',
  serviceName: 'Assessoria em RH',
  serviceSlug: 'assessoria-rh',
  headline: 'Assessoria em RH em Poá',
  description:
    'Assessoria em recursos humanos conforme o escopo publicado para empresas. A associação de cobertura publicada confirma atendimento comercial de Assessoria em RH em Poá.',
  seoTitle: null,
  seoDescription: null,
  publishedAt: '2026-12-01T00:00:00Z',
};

const regionalCoverage = [
  currentArea,
  {
    ...currentArea,
    id: 'area-facilities-poa',
    serviceId: 'service-facilities',
    serviceName: 'Facilities',
    serviceSlug: 'facilities',
  },
  {
    ...currentArea,
    id: 'area-facilities-aruja',
    city: 'Arujá',
    slug: 'aruja',
    isHeadquarters: false,
    serviceId: 'service-facilities',
    serviceName: 'Facilities',
    serviceSlug: 'facilities',
  },
];

const localJobs = [
  {
    id: 'job-poa',
    slug: 'auxiliar-de-laminacao-poa-2026-11',
    title: 'Auxiliar de Laminação',
    city: 'Poá',
    state: 'SP',
    status: 'published',
    expires_at: null,
    imagem_url:
      '/images/vagas/auxiliar-de-laminacao-poa-2026-11/hero-auxiliar-de-laminacao.webp',
    metadata: { approved_for_publication: true, media_purpose: 'hero' },
  },
  {
    id: 'job-aruja',
    slug: 'ajudante-geral-aruja',
    title: 'Ajudante Geral',
    city: 'Arujá',
    state: 'SP',
    status: 'published',
    expires_at: null,
    imagem_url: null,
    metadata: {},
  },
  {
    id: 'job-expired',
    slug: 'vaga-expirada-poa',
    title: 'Vaga Expirada',
    city: 'Poá',
    state: 'SP',
    status: 'published',
    expires_at: '2000-01-01T00:00:00Z',
    imagem_url: null,
    metadata: {},
  },
];

function renderRegionalPage() {
  return render(
    <MemoryRouter initialEntries={['/servicos/assessoria-rh/poa-sp/']}>
      <Routes>
        <Route
          path="/servicos/:slug/:municipio"
          element={<ServicoRegional />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('regional service landing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePublicServiceBySlug.mockReturnValue({
      service: currentService,
      isLoading: false,
      isNotFound: false,
      error: null,
      refetch: vi.fn(),
    } as never);
    mockUsePublicServices.mockReturnValue({
      services: [currentService, relatedService],
      isLoading: false,
      error: null,
      isEmpty: false,
      refetch: vi.fn(),
    } as never);
    mockFindPublishedByServiceAndRegion.mockResolvedValue(currentArea as never);
    mockFindPublicCoverage.mockResolvedValue(regionalCoverage as never);
    mockUsePublicJobs.mockReturnValue({
      jobs: localJobs,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);
  });

  it('shows regional service, related coverage, real local vacancies and a prefilled quote form', async () => {
    renderRegionalPage();

    expect(
      await screen.findByRole('heading', { name: 'Assessoria em RH em Poá' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Acompanhamento de processos de RH'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'Assessoria em RH para empresas em Poá',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('list', { name: 'Benefícios do serviço' }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', {
        name: 'Solicitar orçamento para Assessoria em RH em Poá',
      }),
    ).toHaveAttribute('href', '#solicitar-atendimento');
    expect(screen.getAllByText('Facilities').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('link', { name: /Conhecer o serviço completo/i }),
    ).toHaveAttribute('href', '/servicos/assessoria-rh/');
    const relatedServiceLink = screen.getByRole('link', {
      name: /Conhecer atendimento de Facilities em Poá/i,
    });
    expect(relatedServiceLink).toHaveAttribute(
      'href',
      '/servicos/facilities/poa-sp/',
    );
    expect(relatedServiceLink).toBeVisible();
    expect(
      screen.getByRole('link', { name: /Ver oportunidade/i }),
    ).toHaveAttribute(
      'href',
      `/vagas/${canonicalizePublicJobSlug('auxiliar-de-laminacao-poa-2026-11')}/`,
    );
    expect(
      screen.getByRole('link', { name: /Candidatar-se/i }),
    ).toHaveAttribute(
      'href',
      `/vagas/${canonicalizePublicJobSlug('auxiliar-de-laminacao-poa-2026-11')}/#candidatura`,
    );
    expect(
      screen
        .getAllByRole('img')
        .some(
          (image) =>
            image.getAttribute('src') ===
            '/images/vagas/auxiliar-de-laminacao-poa-2026-11/card-auxiliar-de-laminacao-poa-2026-11.webp',
        ),
    ).toBe(true);
    const quoteHref =
      screen
        .getByRole('link', { name: /^Solicitar orçamento$/i })
        .getAttribute('href') || '';
    const quoteMessage = new URL(quoteHref).searchParams.get('text') || '';
    expect(quoteMessage).toContain('Assessoria em RH');
    expect(quoteMessage).toContain('Poá/SP');
    expect(screen.queryByText('Ajudante Geral')).not.toBeInTheDocument();
    expect(screen.queryByText('Vaga Expirada')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /Perguntas sobre Assessoria em RH em Poá/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Há vagas publicadas em Poá\?/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Reputação oficial da empresa' }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByLabelText('Cidade')).toHaveValue('Poá');
      expect(screen.getByLabelText('Serviço')).toHaveValue('assessoria-rh');
      expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
        'content',
        'index, follow',
      );
      expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
        'href',
        'https://jsempregos.com.br/servicos/assessoria-rh/poa-sp/',
      );
      expect(
        document
          .querySelector('meta[property="og:image"]')
          ?.getAttribute('content'),
      ).toContain('/images/servicos/assessoria-rh.png');
    });

    const jsonLd = JSON.parse(
      document.querySelector('script[type="application/ld+json"]')
        ?.textContent || '{}',
    );
    const serviceSchema = jsonLd['@graph'].find(
      (entry: { '@type': string }) => entry['@type'] === 'Service',
    );
    expect(serviceSchema.areaServed).toEqual({ '@type': 'City', name: 'Poá' });
  });

  it('uses the canonical hero shell and keeps the municipality context in the hero', async () => {
    renderRegionalPage();

    const hero = await screen.findByRole('region', {
      name: 'Apresentação do serviço regional',
    });
    expect(hero).toHaveClass('jse-public-hero', 'jse-public-hero--viewport');
    expect(within(hero).getByText('Poá — SP')).toBeInTheDocument();
    expect(
      within(hero).getByRole('img', {
        name: /Imagem do serviço Assessoria em RH em Poá/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(hero).getByRole('link', {
        name: /Página completa de Assessoria em RH/i,
      }),
    ).toHaveAttribute('href', '/servicos/assessoria-rh/');
  });

  it('keeps the published commercial landing accessible but noindex without regional facts', async () => {
    mockFindPublicCoverage.mockResolvedValue([currentArea] as never);
    mockUsePublicJobs.mockReturnValue({
      jobs: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    renderRegionalPage();

    expect(
      await screen.findByRole('heading', { name: 'Assessoria em RH em Poá' }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
        'content',
        'noindex, nofollow',
      );
    });
  });
});
