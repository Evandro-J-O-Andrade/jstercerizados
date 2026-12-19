import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

if (typeof globalThis.IntersectionObserver === 'undefined') {
  globalThis.IntersectionObserver = class {
    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback) {
      this.callback = callback;
    }

    observe(target: Element) {
      this.callback(
        [
          {
            target,
            isIntersecting: true,
            intersectionRatio: 1,
          } as IntersectionObserverEntry,
        ],
        this as unknown as IntersectionObserver,
      );
    }

    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
}

vi.mock('@/hooks/useServices', () => ({
  usePublicServiceAreas: vi.fn(),
  usePublicServices: vi.fn(),
}));

vi.mock('@/hooks/useJobs', () => ({
  usePublicJobs: vi.fn(),
  isPubliclyExpired: (job: {
    expires_at?: string | null;
    metadata?: Record<string, unknown>;
  }) => {
    const expiresAt = job.expires_at ?? job.metadata?.expires_at;
    return typeof expiresAt === 'string' && Date.parse(expiresAt) <= Date.now();
  },
}));

vi.mock('@/components/common/PageTemplateBanner', () => ({
  PageTemplateBanner: () => null,
}));

import { usePublicServiceAreas, usePublicServices } from '@/hooks/useServices';
import { usePublicJobs } from '@/hooks/useJobs';
import Sobre from './Sobre';

const mockUsePublicServiceAreas = vi.mocked(usePublicServiceAreas);
const mockUsePublicServices = vi.mocked(usePublicServices);
const mockUsePublicJobs = vi.mocked(usePublicJobs);
const repeatedServiceDescription =
  'Texto institucional completo do serviço que não deve aparecer repetido em cada item regional.';

const serviceNames = [
  'Assessoria em RH',
  'Recrutamento e Seleção',
  'Mão de Obra Temporária',
  'Mão de Obra Efetiva',
  'Terceirização',
  'Facilities',
];
const serviceSlugs = [
  'assessoria-rh',
  'recrutamento-selecao',
  'mao-de-obra-temporaria',
  'mao-de-obra-efetiva',
  'terceirizacao',
  'facilities',
];
const serviceBlurbs = [
  'Gestão de pessoas e consultoria estratégica.',
  'Seleção de profissionais qualificados.',
  'Soluções para demandas temporárias.',
  'Contratação de profissionais.',
  'Apoio especializado à operação.',
  'Soluções de apoio e gestão operacional.',
];
const publishedServices = serviceNames.map((title, index) => ({
  id: `service-${index}`,
  slug: serviceSlugs[index],
  title,
  description: `${title} para empresas, conforme o escopo publicado no catálogo de serviços.`,
  shortDescription: serviceBlurbs[index],
  benefits: [],
  image: '',
  icon: 'briefcase',
  category: 'rh',
}));

const createArea = (city: string, serviceName: string, index: number) => ({
  id: `${city}-${index}`,
  municipalityId: `municipality-${city}`,
  city,
  uf: 'SP',
  slug: city.toLowerCase().replace(/ /g, '-'),
  isHeadquarters: city === 'Poá',
  serviceId: `service-${index}`,
  serviceName,
  serviceSlug: serviceSlugs[index],
  headline: null,
  description: repeatedServiceDescription,
  seoTitle: null,
  seoDescription: null,
  publishedAt: null,
});

describe('Sobre regional directory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePublicServices.mockReturnValue({
      services: publishedServices,
      isLoading: false,
      error: null,
      isEmpty: false,
      refetch: vi.fn(),
    } as never);
    mockUsePublicJobs.mockReturnValue({
      jobs: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it('links the institutional About intro to canonical service and vacancy pages', () => {
    mockUsePublicServiceAreas.mockReturnValue({
      municipalities: [],
      areas: [],
      isLoading: false,
      catalogStatus: 'ready',
      coverageStatus: 'ready',
      catalogError: null,
      coverageError: null,
      isEmpty: true,
      refetch: vi.fn(),
    });

    const { container } = render(
      <MemoryRouter>
        <Sobre />
      </MemoryRouter>,
    );
    const introduction = container.querySelector('.jse-public-hero-band p');
    expect(introduction).not.toBeNull();

    const expectedLinks = [
      ['terceirização de serviços', '/servicos/terceirizacao/'],
      ['mão de obra temporária', '/servicos/mao-de-obra-temporaria/'],
      ['mão de obra efetiva', '/servicos/mao-de-obra-efetiva/'],
      ['facilities', '/servicos/facilities/'],
      ['assessoria em RH', '/servicos/assessoria-rh/'],
      ['recrutamento e seleção', '/servicos/recrutamento-selecao/'],
      ['oportunidades de emprego', '/vagas/'],
    ];

    expectedLinks.forEach(([label, href]) => {
      expect(
        within(introduction as HTMLElement).getByRole('link', { name: label }),
      ).toHaveAttribute('href', href);
    });
  });

  it('links selected Mission and Vision phrases without changing the supplied copy', () => {
    mockUsePublicServiceAreas.mockReturnValue({
      municipalities: [],
      areas: [],
      isLoading: false,
      catalogStatus: 'ready',
      coverageStatus: 'ready',
      catalogError: null,
      coverageError: null,
      isEmpty: true,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sobre />
      </MemoryRouter>,
    );

    const textOf = (element: HTMLElement) =>
      (element.textContent ?? '').replace(/\s+/g, ' ').trim();
    const mission = screen.getByRole('heading', { name: 'Nossa Missão' })
      .parentElement as HTMLElement;
    const vision = screen.getByRole('heading', { name: 'Nossa Visão' })
      .parentElement as HTMLElement;
    const missionParagraph = mission.querySelector('p') as HTMLElement;
    const visionParagraph = vision.querySelector('p') as HTMLElement;

    expect(textOf(missionParagraph)).toBe(
      'Otimizar a gestão de soluções eficientes na terceirização de recrutamento e seleção e serviços de facilities, proporcionando serviços de alta qualidade e confiança, encontrando e conectando profissionais aptos com oportunidades de trabalho adequadas, alavancando o sucesso de nossos clientes e candidatos ao oferecer mais transparência e resultados.',
    );
    expect(textOf(visionParagraph)).toBe(
      'Ser reconhecida como parceira estratégica no fornecimento de serviços de facilities e terceirização de mão de obra temporária, destacando-nos pela qualidade, confiabilidade e comprometendo-nos com a excelência em tudo o que fazemos.',
    );
    expect(
      within(mission).getByRole('link', { name: 'terceirização' }),
    ).toHaveAttribute('href', '/servicos/terceirizacao/');
    expect(
      within(mission).getByRole('link', { name: 'recrutamento e seleção' }),
    ).toHaveAttribute('href', '/servicos/recrutamento-selecao/');
    expect(
      within(mission).getByRole('link', { name: 'facilities' }),
    ).toHaveAttribute('href', '/servicos/facilities/');
    expect(
      within(mission).getByRole('link', { name: 'oportunidades de trabalho' }),
    ).toHaveAttribute('href', '/vagas/');
    expect(
      within(vision).getByRole('link', { name: 'facilities' }),
    ).toHaveAttribute('href', '/servicos/facilities/');
    expect(
      within(vision).getByRole('link', { name: 'mão de obra temporária' }),
    ).toHaveAttribute('href', '/servicos/mao-de-obra-temporaria/');
  });

  it('keeps regional service cards visible after selecting a city with no coverage and returning', async () => {
    mockUsePublicServiceAreas.mockReturnValue({
      municipalities: [
        {
          id: 'municipality-1',
          city: 'Poá',
          uf: 'SP',
          slug: 'poa',
          isHeadquarters: true,
          displayOrder: 1,
        },
        {
          id: 'municipality-2',
          city: 'Ferraz de Vasconcelos',
          uf: 'SP',
          slug: 'ferraz',
          isHeadquarters: false,
          displayOrder: 2,
        },
        {
          id: 'municipality-3',
          city: 'Arujá',
          uf: 'SP',
          slug: 'aruja',
          isHeadquarters: false,
          displayOrder: 3,
        },
      ],
      areas: [
        ...serviceNames.map((name, index) => createArea('Poá', name, index)),
        ...serviceNames.map((name, index) =>
          createArea('Ferraz de Vasconcelos', name, index),
        ),
      ],
      isLoading: false,
      catalogStatus: 'ready',
      coverageStatus: 'ready',
      catalogError: null,
      coverageError: null,
      isEmpty: false,
      refetch: vi.fn(),
    });
    mockUsePublicJobs.mockReturnValue({
      jobs: [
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
          id: 'job-other-city',
          slug: 'vaga-sao-paulo',
          title: 'Vaga em São Paulo',
          city: 'São Paulo',
          state: 'SP',
          status: 'published',
          expires_at: null,
          metadata: {},
        },
        {
          id: 'job-expired',
          slug: 'vaga-expirada',
          title: 'Vaga expirada',
          city: 'Poá',
          state: 'SP',
          status: 'published',
          expires_at: '2000-01-01T00:00:00.000Z',
          metadata: {},
        },
        ...Array.from({ length: 14 }, (_, index) => ({
          id: `job-aruja-${index}`,
          slug: `vaga-aruja-${index}`,
          title: `Oportunidade ${index + 1}`,
          city: 'Arujá',
          state: 'SP',
          status: 'published',
          expires_at: null,
          metadata: {},
        })),
      ] as never,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sobre />
      </MemoryRouter>,
    );

    let regionalCoverage = within(
      screen.getByRole('region', { name: /Cobertura em/ }),
    );
    const municipalitySelect = screen.getByRole('combobox', {
      name: /Selecione seu município/i,
    });

    expect(
      screen.getByRole('searchbox', {
        name: /Pesquisar município no catálogo regional/i,
      }),
    ).toBeInTheDocument();
    expect(municipalitySelect).toHaveValue('poa');
    expect(
      regionalCoverage.getByRole('heading', { name: /Poá — SP/i }),
    ).toBeInTheDocument();
    expect(
      regionalCoverage.getByText(/Sede da J&S Empregos/i),
    ).toBeInTheDocument();
    expect(
      regionalCoverage.getByRole('group', { name: 'Serviços disponíveis' }),
    ).toHaveTextContent('6');
    expect(
      regionalCoverage.getByRole('group', { name: 'Vagas publicadas' }),
    ).toHaveTextContent('1');
    expect(
      screen.getByRole('heading', { name: 'Nossa presença regional' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Municípios no catálogo' }),
    ).toHaveTextContent('3');
    expect(
      screen.getByRole('group', { name: 'Municípios com cobertura' }),
    ).toHaveTextContent('2');
    expect(
      screen.getByRole('group', { name: 'Vagas publicadas no total' }),
    ).toHaveTextContent('16');
    expect(
      regionalCoverage.getByRole('heading', {
        name: /Conheça nossos serviços na região/i,
      }),
    ).toBeInTheDocument();
    expect(
      regionalCoverage.getByRole('heading', { name: 'Facilities' }),
    ).toBeInTheDocument();
    expect(regionalCoverage.getByText(serviceBlurbs[5])).toBeInTheDocument();
    expect(
      regionalCoverage
        .getAllByRole('img', { name: /Facilities.*J&S Empregos/i })
        .some(
          (image) =>
            image.getAttribute('src') ===
            '/images/servicos/facilities/facilities-real.webp',
        ),
    ).toBe(true);
    expect(
      regionalCoverage.getAllByRole('link', {
        name: /Conhecer atendimento em Poá/i,
      }),
    ).toHaveLength(6);
    expect(
      regionalCoverage.getByRole('link', {
        name: /Conhecer atendimento em Poá.*Assessoria em RH/i,
      }),
    ).toHaveAttribute('href', '/servicos/assessoria-rh/poa-sp/');
    expect(
      regionalCoverage.getByRole('link', {
        name: /Conhecer serviço completo.*Assessoria em RH/i,
      }),
    ).toHaveAttribute('href', '/servicos/assessoria-rh/');
    expect(
      regionalCoverage.getByRole('link', {
        name: /Ver oportunidade.*Auxiliar de Laminação/i,
      }),
    ).toHaveAttribute('href', '/vagas/auxiliar-de-laminacao-poa/');
    expect(
      regionalCoverage
        .getAllByRole('img')
        .some(
          (image) =>
            image.getAttribute('src') ===
            '/images/vagas/auxiliar-de-laminacao-poa-2026-11/card-auxiliar-de-laminacao-poa-2026-11.webp',
        ),
    ).toBe(true);
    expect(
      regionalCoverage.queryByRole('img', { name: /Vaga em São Paulo/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Equipe e operação de Facilities/i }),
    ).toHaveAttribute(
      'src',
      '/images/servicos/facilities/facilities-real.webp',
    );
    expect(
      regionalCoverage.queryByText(repeatedServiceDescription),
    ).not.toBeInTheDocument();

    fireEvent.change(municipalitySelect, { target: { value: 'ferraz' } });
    regionalCoverage = within(
      screen.getByRole('region', {
        name: /Cobertura em Ferraz de Vasconcelos/,
      }),
    );
    expect(
      regionalCoverage.getByRole('heading', {
        name: /Ferraz de Vasconcelos — SP/i,
      }),
    ).toBeInTheDocument();
    expect(
      regionalCoverage.getByRole('group', { name: 'Serviços disponíveis' }),
    ).toHaveTextContent('6');
    expect(
      regionalCoverage.getByRole('group', { name: 'Vagas publicadas' }),
    ).toHaveTextContent('0');
    expect(
      regionalCoverage.getByText(/Nenhuma vaga publicada neste município/i),
    ).toBeInTheDocument();
    expect(
      regionalCoverage.queryByRole('link', { name: /Auxiliar de Laminação/i }),
    ).not.toBeInTheDocument();
    expect(
      regionalCoverage.getAllByRole('link', {
        name: /Conhecer atendimento em Ferraz de Vasconcelos/i,
      }),
    ).toHaveLength(6);

    fireEvent.change(municipalitySelect, { target: { value: 'aruja' } });
    regionalCoverage = within(
      screen.getByRole('region', { name: /Cobertura em Arujá/ }),
    );
    expect(
      regionalCoverage.getByRole('heading', { name: /Arujá — SP/i }),
    ).toBeInTheDocument();
    expect(
      regionalCoverage.getByRole('group', { name: 'Serviços disponíveis' }),
    ).toHaveTextContent('0');
    expect(
      regionalCoverage.getByRole('group', { name: 'Vagas publicadas' }),
    ).toHaveTextContent('14');
    expect(
      regionalCoverage.getByText(
        /Nenhum serviço publicado para este município/i,
      ),
    ).toBeInTheDocument();
    expect(
      regionalCoverage.queryByRole('link', {
        name: /Conhecer atendimento em Arujá/i,
      }),
    ).not.toBeInTheDocument();

    fireEvent.change(municipalitySelect, { target: { value: 'poa' } });
    regionalCoverage = within(
      screen.getByRole('region', { name: /Cobertura em Poá/ }),
    );
    const poaServiceLinks = regionalCoverage.getAllByRole('link', {
      name: /Conhecer atendimento em Poá/i,
    });
    expect(poaServiceLinks).toHaveLength(6);
    await waitFor(() => {
      poaServiceLinks.forEach((link) => {
        expect(link.closest('article')).toHaveStyle({ opacity: '1' });
      });
    });
  }, 15_000);

  it('shows an explicit unavailable state when the regional catalog view is absent', () => {
    mockUsePublicServiceAreas.mockReturnValue({
      municipalities: [],
      areas: [],
      isLoading: false,
      catalogStatus: 'unavailable',
      coverageStatus: 'ready',
      catalogError: null,
      coverageError: null,
      isEmpty: true,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sobre />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/catálogo regional ainda não está instalado/i),
    ).toBeInTheDocument();
  });

  it('keeps a published commercial landing link even when that page has no SEO supplement yet', () => {
    mockUsePublicServiceAreas.mockReturnValue({
      municipalities: [
        {
          id: 'municipality-suzano',
          city: 'Suzano',
          uf: 'SP',
          slug: 'suzano',
          isHeadquarters: false,
          displayOrder: 1,
        },
      ],
      areas: [createArea('Suzano', 'Assessoria em RH', 0)],
      isLoading: false,
      catalogStatus: 'ready',
      coverageStatus: 'ready',
      catalogError: null,
      coverageError: null,
      isEmpty: false,
      refetch: vi.fn(),
    });
    mockUsePublicJobs.mockReturnValue({
      jobs: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sobre />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('link', {
        name: /Conhecer atendimento em Suzano: Assessoria em RH/i,
      }),
    ).toHaveAttribute('href', '/servicos/assessoria-rh/suzano-sp/');
    expect(
      screen.getByText(/Nenhuma vaga publicada neste município/i),
    ).toBeInTheDocument();
  });

  it('distinguishes an installed but empty catalog from an unavailable view', () => {
    mockUsePublicServiceAreas.mockReturnValue({
      municipalities: [],
      areas: [],
      isLoading: false,
      catalogStatus: 'ready',
      coverageStatus: 'ready',
      catalogError: null,
      coverageError: null,
      isEmpty: true,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Sobre />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/Nenhum município foi publicado no catálogo regional/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Não há associações de serviço publicadas/i),
    ).toBeInTheDocument();
  });
});
