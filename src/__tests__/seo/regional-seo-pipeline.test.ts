import { describe, expect, it } from 'vitest';
// @ts-expect-error script .mjs sem tipos — helpers puros exportados pelo gerador
import {
  buildRegionalItems,
  buildSeoInventoryCsv,
  fetchPublishedJobs,
  fetchPublishedServiceAreas,
  isSourceArtMetadata,
  normalizeLoc,
  parseServiceArea,
  slugifyGeo,
  toSitemapImageUrl,
  urlEntry,
} from '../../../scripts/generate-seo-files.mjs';

/**
 * Fonte regional: linhas `service_areas` PUBLICADAS no CMS (serviço +
 * município/UF de cobertura aprovada da J&S). Correção 12/12/2026:
 * `company_locations` são endereços de empresas clientes e NUNCA geram
 * página regional — nenhum produto cartesiano é emitido.
 */
describe('pipeline SEO regional (gerador)', () => {
  const SVC = '11111111-1111-1111-1111-111111111111';
  const area = (over: Record<string, unknown> = {}) => ({
    service_id: SVC,
    city: 'Arujá',
    uf: 'SP',
    status: 'published',
    published_at: '2026-12-01T00:00:00Z',
    headline: 'Atendimento planejado para empresas desta região',
    description:
      'Nossa equipe coordena as rotinas de atendimento conforme o escopo definido com cada empresa e os horários de cada unidade. O planejamento considera os acessos, a distribuição das equipes e o acompanhamento das atividades contratadas. A operação é alinhada com os responsáveis locais para registrar solicitações, monitorar a execução e ajustar o atendimento às condições reais de cada operação.',
    seo_title: 'Serviços planejados para empresas da região',
    seo_description:
      'Conheça como o atendimento regional é planejado e acompanhado conforme o escopo, os horários e as condições de operação de cada empresa.',
    ...over,
  });
  const localJobs = [
    {
      id: 'job-aruja',
      status: 'published',
      city: 'Arujá',
      state: 'SP',
      expires_at: null,
      metadata: {},
    },
    {
      id: 'job-poa',
      status: 'published',
      city: 'Poá',
      state: 'SP',
      expires_at: null,
      metadata: {},
    },
  ];

  it('slugifica município com acentos como geo-slug.ts', () => {
    expect(slugifyGeo('Arujá')).toBe('aruja');
    expect(slugifyGeo('São Paulo')).toBe('sao-paulo');
    expect(slugifyGeo('Poá')).toBe('poa');
  });

  it('reconhece service_area publicada com city/uf válidos', () => {
    expect(parseServiceArea(area())).toEqual({
      serviceId: SVC,
      city: 'Arujá',
      uf: 'SP',
      region: 'Arujá/SP',
      slug: 'aruja-sp',
      publishedAt: '2026-12-01T00:00:00Z',
      isHeadquarters: false,
      headline: 'Atendimento planejado para empresas desta região',
      description:
        'Nossa equipe coordena as rotinas de atendimento conforme o escopo definido com cada empresa e os horários de cada unidade. O planejamento considera os acessos, a distribuição das equipes e o acompanhamento das atividades contratadas. A operação é alinhada com os responsáveis locais para registrar solicitações, monitorar a execução e ajustar o atendimento às condições reais de cada operação.',
      seoTitle: 'Serviços planejados para empresas da região',
      seoDescription:
        'Conheça como o atendimento regional é planejado e acompanhado conforme o escopo, os horários e as condições de operação de cada empresa.',
    });
    expect(
      parseServiceArea(
        area({
          headline: 'Terceirização em Arujá',
          description: 'Atendimento...',
        }),
      )?.headline,
    ).toBe('Terceirização em Arujá');
    expect(parseServiceArea(area({ city: 'Poá', uf: 'sp' }))?.slug).toBe(
      'poa-sp',
    );
  });

  it('rejeita rascunho, endereço de cliente e formato inválido — nunca infere cobertura', () => {
    expect(parseServiceArea(area({ status: 'draft' }))).toBeNull();
    // Forma de company_locations (address jsonb, sem service_id): não é fonte.
    expect(
      parseServiceArea({
        address: { city: 'Arujá', state: 'SP' },
        status: 'active',
      }),
    ).toBeNull();
    expect(parseServiceArea(area({ service_id: '' }))).toBeNull();
    expect(parseServiceArea(area({ uf: 'São Paulo' }))).toBeNull();
    expect(parseServiceArea(null)).toBeNull();
  });

  it('gera exatamente uma URL por service_area publicada do serviço publicado', () => {
    const services = [
      {
        id: SVC,
        slug: 'terceirizacao-limpeza',
        published_at: '2026-11-01T00:00:00Z',
        status: 'published',
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        slug: 'facilities',
        published_at: null,
        status: 'published',
      },
    ];
    const areas = [
      parseServiceArea(area()),
      parseServiceArea(area({ city: 'Poá' })),
      // Área de outro serviço não publicado nesta lista: ignorada.
      parseServiceArea(
        area({
          service_id: '99999999-9999-9999-9999-999999999999',
          city: 'Mogi das Cruzes',
        }),
      ),
    ];
    expect(buildRegionalItems(services, areas, localJobs)).toEqual([
      {
        path: '/servicos/terceirizacao-limpeza/aruja-sp',
        lastmod: '2026-12-01',
        region: 'Arujá/SP',
        serviceSlug: 'terceirizacao-limpeza',
      },
      {
        path: '/servicos/terceirizacao-limpeza/poa-sp',
        lastmod: '2026-12-01',
        region: 'Poá/SP',
        serviceSlug: 'terceirizacao-limpeza',
      },
    ]);
  });

  it('serviço em rascunho na lista nunca gera regional, mesmo com área publicada', () => {
    const draftSvc = [
      {
        id: SVC,
        slug: 'terceirizacao-limpeza',
        published_at: null,
        status: 'draft',
      },
    ];
    expect(buildRegionalItems(draftSvc, [parseServiceArea(area())])).toEqual(
      [],
    );
  });

  it('área publicada sem descrição regional é inelegível (título+cidade não indexa)', () => {
    const services = [
      { id: SVC, slug: 'facilities', published_at: null, status: 'published' },
    ];
    expect(
      buildRegionalItems(services, [
        parseServiceArea(area({ description: null })),
      ]),
    ).toEqual([]);
    expect(
      buildRegionalItems(services, [
        parseServiceArea(area({ description: '  ' })),
      ]),
    ).toEqual([]);
  });

  it('allows reused service text when another published service is associated with the municipality', () => {
    const serviceDescription =
      'A J&S oferece assessoria e gestão de facilities para empresas, com planejamento operacional, equipes treinadas, acompanhamento das rotinas e foco na continuidade dos serviços contratados.';
    const relatedServiceId = '22222222-2222-2222-2222-222222222222';
    const services = [
      {
        id: SVC,
        slug: 'facilities',
        status: 'published',
        description: serviceDescription,
      },
      {
        id: relatedServiceId,
        slug: 'assessoria-rh',
        status: 'published',
        description: 'Assessoria em RH para empresas.',
      },
    ];
    const copied = parseServiceArea(
      area({
        city: 'Poá',
        description: `Em Poá, ${serviceDescription} O atendimento considera a região de Poá e municípios próximos.`,
      }),
    );
    const related = parseServiceArea(
      area({ service_id: relatedServiceId, city: 'Poá' }),
    );

    expect(buildRegionalItems(services, [copied, related])).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: '/servicos/facilities/poa-sp' }),
        expect.objectContaining({ path: '/servicos/assessoria-rh/poa-sp' }),
      ]),
    );
  });

  it('does not count unrelated or expired vacancies as regional editorial context', () => {
    const services = [{ id: SVC, slug: 'facilities', status: 'published' }];
    const publishedArea = parseServiceArea(area());

    expect(
      buildRegionalItems(
        services,
        [publishedArea],
        [
          {
            id: 'job-poa',
            status: 'published',
            city: 'Poá',
            state: 'SP',
            expires_at: null,
            metadata: {},
          },
        ],
      ),
    ).toEqual([]);
    expect(
      buildRegionalItems(
        services,
        [publishedArea],
        [
          {
            id: 'job-expired',
            status: 'published',
            city: 'Arujá',
            state: 'SP',
            expires_at: '2000-01-01T00:00:00.000Z',
            metadata: {},
          },
        ],
      ),
    ).toEqual([]);
  });

  it('does not treat a title/city plus generic copy as complete regional editorial content', () => {
    const services = [{ id: SVC, slug: 'facilities', status: 'published' }];
    const thin = parseServiceArea(
      area({
        headline: 'Facilities em Arujá',
        description: 'Atendimento regional aprovado para empresas da cidade.',
        seo_title: null,
        seo_description: null,
      }),
    );

    expect(buildRegionalItems(services, [thin], localJobs)).toEqual([]);
  });

  it('sem service_areas publicadas, nenhuma página regional é gerada (sem produto cartesiano)', () => {
    const services = [
      { id: SVC, slug: 'facilities', published_at: null, status: 'published' },
    ];
    expect(buildRegionalItems(services, [])).toEqual([]);
    expect(buildRegionalItems(services, [null])).toEqual([]);
    expect(
      buildRegionalItems(services, [
        parseServiceArea(area({ status: 'draft' })),
      ]),
    ).toEqual([]);
  });

  it('CSV de inventário sai das mesmas entries, com tipo/região/canonical e escape', () => {
    const csv = buildSeoInventoryCsv(
      [
        {
          type: 'service-regional',
          entries: [
            {
              loc: 'https://jsempregos.com.br/servicos/facilities/poa-sp/',
              lastmod: '2026-12-01',
              region: 'Poá/SP',
            },
          ],
        },
        {
          type: 'page',
          entries: [{ loc: 'https://jsempregos.com.br/sobre/', lastmod: null }],
        },
      ],
      '2026-12-12T00:00:00.000Z',
    );
    const lines = csv.trim().split('\n');
    // Colunas históricas preservadas; image_urls/www_alias/http_validation
    // são acréscimos ao final (alias www nunca é URL indexável).
    expect(lines[0]).toBe(
      'url,canonical,page_type,region,publish_status,lastmod,generated_at,image_urls,www_alias,http_validation',
    );
    expect(lines).toContain(
      'https://jsempregos.com.br/servicos/facilities/poa-sp/,https://jsempregos.com.br/servicos/facilities/poa-sp/,service-regional,Poá/SP,published,2026-12-01,2026-12-12T00:00:00.000Z,,https://www.jsempregos.com.br/servicos/facilities/poa-sp/,não verificado',
    );
    expect(lines).toContain(
      'https://jsempregos.com.br/sobre/,https://jsempregos.com.br/sobre/,page,,published,,2026-12-12T00:00:00.000Z,,https://www.jsempregos.com.br/sobre/,não verificado',
    );
  });

  it('normaliza URLs do prerender com a mesma barra final do sitemap', () => {
    expect(
      normalizeLoc('https://jsempregos.com.br/servicos/facilities/poa-sp'),
    ).toBe('https://jsempregos.com.br/servicos/facilities/poa-sp/');
    expect(normalizeLoc('https://jsempregos.com.br/assets/app.js')).toBe(
      'https://jsempregos.com.br/assets/app.js',
    );
  });

  it('sitemap de imagens: só imagem editorial real existente ou HTTPS remota', () => {
    expect(toSitemapImageUrl('/images/sobre/ceo.png')).toBe(
      'https://jsempregos.com.br/images/sobre/ceo.png',
    );
    expect(
      toSitemapImageUrl('/images/sobre/arquivo-que-nao-existe.png'),
    ).toBeNull();
    expect(
      toSitemapImageUrl('https://storage.example.com/media/foto.jpg'),
    ).toBe('https://storage.example.com/media/foto.jpg');
    expect(
      toSitemapImageUrl('http://storage.example.com/media/foto.jpg'),
    ).toBeNull();
    expect(toSitemapImageUrl('')).toBeNull();
    expect(toSitemapImageUrl(null)).toBeNull();
  });

  it('urlEntry emite image:loc somente para imagens resolvidas', () => {
    const xml = urlEntry('https://jsempregos.com.br/sobre/', '2026-12-01', [
      '/images/sobre/banner-js-empregos.jpg',
      '/images/sobre/ceo.png',
      '/images/sobre/nao-existe.png',
    ]);
    expect(xml).toContain(
      '<image:loc>https://jsempregos.com.br/images/sobre/banner-js-empregos.jpg</image:loc>',
    );
    expect(xml).toContain(
      '<image:loc>https://jsempregos.com.br/images/sobre/ceo.png</image:loc>',
    );
    expect(xml).not.toContain('nao-existe.png');
    expect(urlEntry('https://jsempregos.com.br/faq/', null)).not.toContain(
      'image:loc',
    );
  });

  it('gate de mídia de vaga: arte do anunciante nunca vira imagem editorial', () => {
    expect(
      isSourceArtMetadata({ source: 'banner_fornecido_pelo_proprietario' }),
    ).toBe(true);
    expect(isSourceArtMetadata({ image_kind: 'cartaz' })).toBe(true);
    expect(isSourceArtMetadata({ imagem_url: '/images/vagas/foto.jpg' })).toBe(
      false,
    );
    expect(isSourceArtMetadata(null)).toBe(false);
  });

  it('consulta a view publica de cobertura regional, nao a tabela privada', async () => {
    const calls: string[] = [];
    const rows = [
      {
        area_id: 'area-1',
        municipality_id: 'municipality-1',
        service_id: SVC,
        city: 'Aruja',
        uf: 'SP',
        service_slug: 'terceirizacao-limpeza',
        published_at: '2026-12-01T00:00:00Z',
        headline: 'Atendimento planejado para empresas desta região',
        description:
          'Nossa equipe coordena as rotinas de atendimento conforme o escopo definido com cada empresa e os horários de cada unidade. O planejamento considera os acessos, a distribuição das equipes e o acompanhamento das atividades contratadas. A operação é alinhada com os responsáveis locais para registrar solicitações, monitorar a execução e ajustar o atendimento às condições reais de cada operação.',
        seo_title: 'Serviços planejados para empresas da região',
        seo_description:
          'Conheça como o atendimento regional é planejado e acompanhado conforme o escopo, os horários e as condições de operação de cada empresa.',
      },
    ];
    const query = {
      select() {
        return this;
      },
      eq() {
        return this;
      },
      then(resolve: (value: { data: typeof rows; error: null }) => unknown) {
        return Promise.resolve(resolve({ data: rows, error: null }));
      },
    };
    const result = await fetchPublishedServiceAreas(
      {
        from(name: string) {
          calls.push(name);
          return query;
        },
      },
      'tenant-js-empregos',
    );

    expect(calls).toEqual(['public_regional_coverage_v1']);
    expect(result).toEqual([
      expect.objectContaining({ serviceId: SVC, slug: 'aruja-sp' }),
    ]);
  });

  it('fetches published vacancies with city/UF so editorial context uses real locations', async () => {
    let selected = '';
    const rows = [
      {
        id: 'job-aruja',
        slug: 'job-aruja',
        status: 'published',
        expires_at: null,
        metadata: {},
        city: 'Arujá',
        state: 'SP',
      },
      {
        id: 'job-expired',
        slug: 'job-expired',
        status: 'published',
        expires_at: '2000-01-01T00:00:00Z',
        metadata: {},
        city: 'Arujá',
        state: 'SP',
      },
    ];
    const query = {
      select(columns: string) {
        selected = columns;
        return this;
      },
      eq() {
        return this;
      },
      not() {
        return this;
      },
      then(resolve: (value: { data: typeof rows; error: null }) => unknown) {
        return Promise.resolve(resolve({ data: rows, error: null }));
      },
    };
    const jobs = await fetchPublishedJobs(
      { from: () => query },
      'tenant-js-empregos',
    );

    expect(selected).toContain('city,state');
    expect(jobs).toEqual([
      expect.objectContaining({ id: 'job-aruja', city: 'Arujá', state: 'SP' }),
    ]);
  });
});
