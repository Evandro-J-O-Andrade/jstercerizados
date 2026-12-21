import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBlogEntry,
  buildJobEntry,
  buildRegionalServiceContext,
  buildRegionalServiceEntry,
  canonicalizePublishedInternalLinks,
  injectHtml,
  renderBody,
  selectPrerenderBlogPosts,
} from './prerender-public-seo.mjs';

test('regional service prerender carries local coverage, related services, real jobs, canonical and Service.areaServed', () => {
  const service = {
    id: 'service-assessoria-rh',
    slug: 'assessoria-rh',
    name: 'Assessoria em RH',
    description: 'Assessoria em recursos humanos para empresas conforme o escopo do serviço publicado.',
    short_description: 'Gestão de pessoas e consultoria estratégica.',
    seo_title: null,
    seo_description: null,
    hero_image_url: '/images/servicos/assessoria-rh.png',
    card_image_url: '/images/servicos/assessoria-rh.png',
    status: 'published',
  };
  const area = {
    serviceId: service.id,
    city: 'Poá',
    uf: 'SP',
    region: 'Poá/SP',
    slug: 'poa-sp',
    publishedAt: '2026-12-01T00:00:00Z',
    headline: 'Assessoria em RH em Poá',
    description: 'Assessoria em recursos humanos conforme o escopo publicado para empresas. A associação publicada confirma cobertura comercial em Poá.',
    seoTitle: null,
    seoDescription: null,
    isHeadquarters: true,
  };
  const context = {
    relatedServiceIds: [service.id, 'service-facilities'],
    publishedJobIds: ['job-poa'],
    relatedServices: [{
      id: 'service-facilities',
      name: 'Facilities',
      path: '/servicos/facilities/poa-sp',
      description: 'Soluções de apoio e gestão operacional.',
      image: '/images/servicos/facilities/facilities-real.webp',
    }],
    jobs: [{
      id: 'job-poa',
      slug: 'auxiliar-de-laminacao-poa-2026-11',
      title: 'Auxiliar de Laminação',
      city: 'Poá',
      state: 'SP',
      status: 'published',
      expires_at: null,
      imagem_url: '/images/vagas/auxiliar-de-laminacao-poa-2026-11/hero-auxiliar-de-laminacao.webp',
      metadata: { approved_for_publication: true },
      description: 'Oportunidade publicada pela J&S Empregos.',
    }],
    faqItems: [{
      question: 'Perguntas sobre cobertura publicada em Poá',
      answer: 'A consulta inclui os serviços e vagas publicados para o município.',
    }],
  };
  const entry = buildRegionalServiceEntry(service, area, context);
  const html = injectHtml(
    '<!doctype html><html><head></head><body><div id="root"></div></body></html>',
    entry,
    [service, { ...context.relatedServices[0], slug: 'facilities', short_description: context.relatedServices[0].description }],
    context.jobs,
    [],
    [entry.path, '/servicos/assessoria-rh', '/servicos/facilities/poa-sp', '/vagas/auxiliar-de-laminacao-poa/'],
  );

  assert.equal(entry.path, '/servicos/assessoria-rh/poa-sp');
  assert.match(html, /rel="canonical" href="https:\/\/jsempregos\.com\.br\/servicos\/assessoria-rh\/poa-sp\/"/);
  assert.match(html, /href="\/servicos\/assessoria-rh\/"/);
  assert.match(html, /href="\/servicos\/facilities\/poa-sp\/"/);
  assert.match(html, /href="\/vagas\/auxiliar-de-laminacao-poa\/"/);
  assert.match(html, /<h2>Serviços relacionados na região<\/h2>/);
  assert.match(html, /Soluções de apoio e gestão operacional\./);
  assert.match(html, /Oportunidades em Poá/);
  assert.match(html, /<h2>Perguntas sobre Assessoria em RH em Poá<\/h2>/);
  assert.match(html, /Perguntas sobre cobertura publicada em Poá/);
  assert.match(html, /alt="Imagem ilustrativa do serviço Assessoria em RH; cobertura comercial publicada em Poá\/SP\."/);
  assert.match(html, /alt="Imagem editorial da oportunidade Auxiliar de Laminação em Poá"/);
  assert.match(html, /og:image/);
  assert.match(html, /property="og:image:alt" content="Imagem ilustrativa do serviço Assessoria em RH/);

  const jsonLdMatch = html.match(/<script data-seo="1" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdMatch);
  const graph = JSON.parse(jsonLdMatch[1])['@graph'];
  const serviceSchema = graph.find((item) => item['@type'] === 'Service');
  assert.deepEqual(serviceSchema.areaServed, { '@type': 'City', name: 'Poá' });
  const breadcrumb = graph.find((item) => item['@type'] === 'BreadcrumbList');
  assert.ok(breadcrumb.itemListElement.some((item) => item.item.endsWith('/servicos/assessoria-rh/')));
});

test('vacancy prerender canonicalizes the alias across route, canonical, Open Graph, and JobPosting', () => {
  const job = {
    slug: 'auxiliar-de-laminacao-poa-2026-11',
    title: 'Auxiliar de Laminação',
    city: 'Poá',
    state: 'SP',
    description: 'Oportunidade publicada pela J&S Empregos.',
    published_at: '2026-11-01T00:00:00.000Z',
  };
  const entry = buildJobEntry(job);
  const html = injectHtml(
    '<!doctype html><html><head></head><body><div id="root"></div></body></html>',
    entry,
    [],
    [job],
    [],
    ['/vagas/', entry.path],
  );
  const canonicalUrl =
    'https://jsempregos.com.br/vagas/auxiliar-de-laminacao-poa/';

  assert.equal(entry.path, '/vagas/auxiliar-de-laminacao-poa/');
  assert.match(html, new RegExp(`rel="canonical" href="${canonicalUrl}"`));
  assert.match(html, new RegExp(`property="og:url" content="${canonicalUrl}"`));

  const jsonLdMatch = html.match(
    /<script data-seo="1" type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  assert.ok(jsonLdMatch);
  const graph = JSON.parse(jsonLdMatch[1])['@graph'];
  assert.equal(
    graph.find((item) => item['@type'] === 'JobPosting').url,
    canonicalUrl,
  );
});

test('regional prerender context includes only published service relationships and current local vacancies', () => {
  const area = {
    serviceId: 'service-assessoria-rh',
    city: 'Poá',
    uf: 'SP',
    region: 'Poá/SP',
    slug: 'poa-sp',
    isHeadquarters: true,
    description: 'Assessoria em RH conforme a cobertura publicada em Poá para empresas da região.',
  };
  const areas = [
    area,
    { ...area, serviceId: 'service-facilities' },
    { ...area, city: 'Arujá', uf: 'SP', slug: 'aruja-sp', serviceId: 'service-aruja' },
  ];
  const services = [
    { id: 'service-assessoria-rh', slug: 'assessoria-rh', name: 'Assessoria em RH', status: 'published' },
    { id: 'service-facilities', slug: 'facilities', name: 'Facilities', short_description: 'Soluções de apoio.', status: 'published', hero_image_url: '/images/servicos/facilities/facilities-real.webp' },
    { id: 'service-aruja', slug: 'servico-aruja', name: 'Serviço de Arujá', status: 'published' },
  ];
  const jobs = [
    { id: 'job-poa', slug: 'job-poa', title: 'Auxiliar de Laminação', city: 'Poá', state: 'SP', status: 'published', expires_at: null },
    { id: 'job-aruja', slug: 'job-aruja', title: 'Ajudante Geral', city: 'Arujá', state: 'SP', status: 'published', expires_at: null },
    { id: 'job-expired', slug: 'job-expired', title: 'Vaga encerrada', city: 'Poá', state: 'SP', status: 'published', expires_at: '2000-01-01T00:00:00Z' },
  ];

  const context = buildRegionalServiceContext(area, areas, services, jobs);

  assert.deepEqual(context.relatedServiceIds, ['service-assessoria-rh', 'service-facilities']);
  assert.deepEqual(context.publishedJobIds, ['job-poa']);
  assert.equal(context.isHeadquarters, true);
  assert.deepEqual(context.relatedServices.map((service) => service.name), ['Facilities']);
  assert.deepEqual(context.jobs.map((job) => job.title), ['Auxiliar de Laminação']);
  assert.match(context.faqItems[0].answer, /Facilities/);
});

test('prerender source selection prefers CMS rows and suppresses local fallback after a successful empty read', () => {
  const local = [{ slug: 'artigo-real', title: 'Local', blocks: [] }];
  const remote = [{ slug: 'artigo-real', title: 'CMS', status: 'published', content_kind: 'ARTICLE' }];

  assert.deepEqual(selectPrerenderBlogPosts(local, remote, true), remote);
  assert.deepEqual(selectPrerenderBlogPosts(local, [], true), []);
  assert.deepEqual(selectPrerenderBlogPosts(local, [], false), local);
});

test('prerender canonicalizes only links to known public HTML routes', () => {
  const html = '<a href="/blog/artigo">Artigo</a><a href="/api/seo-generate">API</a><a href="/images/capa.webp">Imagem</a>';
  const result = canonicalizePublishedInternalLinks(html, ['/blog/artigo', '/']);

  assert.equal(
    result,
    '<a href="/blog/artigo/">Artigo</a><a href="/api/seo-generate">API</a><a href="/images/capa.webp">Imagem</a>',
  );
});

test('prerender canonicalizes vacancy aliases and keeps query/fragment order', () => {
  const html = canonicalizePublishedInternalLinks(
    '<a href="/vagas/auxiliar-de-laminacao-poa-2026-11?origem=blog#candidatura">Candidate-se</a>',
    ['/vagas/auxiliar-de-laminacao-poa/'],
  );

  assert.equal(
    html,
    '<a href="/vagas/auxiliar-de-laminacao-poa/?origem=blog#candidatura">Candidate-se</a>',
  );
});

test('CMS blog envelopes prerender the original editorial blocks and ALT instead of raw JSON', () => {
  const article = {
    slug: 'artigo-cms-real',
    title: 'Artigo CMS real',
    excerpt: 'Resumo editorial preservado.',
    date: '2026-12-18',
    updatedDate: '2026-12-18',
    readTime: '6 min',
    category: 'Carreira',
    authorName: 'J&S Empregos LTDA',
    keywords: ['carreira'],
    blocks: [
      { type: 'paragraph', text: 'Corpo integral vindo do CMS.' },
      { type: 'image', src: '/images/blog/curriculo/galeria/foto-01.webp', alt: 'ALT original CMS', caption: 'Legenda original.' },
      { type: 'cta', label: 'Ver vagas', href: '/vagas' },
    ],
    coverImage: '/images/blog/curriculo/capa.webp',
    cardImage: '/images/blog/curriculo/card-sem-texto.webp',
    gallery: ['/images/blog/curriculo/galeria/foto-02.webp'],
    imageAlt: 'ALT da capa original',
  };
  const post = {
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    content: JSON.stringify({ format: 'jse-blog-article', version: 1, article }),
    content_kind: 'ARTICLE',
    cover_image_url: article.coverImage,
    published_at: '2026-12-18T12:00:00.000Z',
    updated_at: '2026-12-18T12:00:00.000Z',
  };

  const html = canonicalizePublishedInternalLinks(
    renderBody(buildBlogEntry(post), [], [], []),
    ['/vagas/'],
  );

  assert.match(html, /Corpo integral vindo do CMS\./);
  assert.match(html, /alt="ALT da capa original"/);
  assert.match(html, /alt="ALT original CMS"/);
  assert.match(html, /href="\/vagas\/"/);
  assert.match(html, /J&amp;S Empregos LTDA/);
  assert.doesNotMatch(html, /jse-blog-article|"format"\s*:/);
});

test('prerendered /sobre includes CEO, Como Trabalhamos and identified Google place links without ratings', () => {
  const html = injectHtml(
    '<!doctype html><html><head></head><body><div id="root"></div></body></html>',
    {
      kind: 'static',
      path: '/sobre',
      name: 'Sobre a J&S Empregos',
      title: 'Sobre a J&S Empregos | J&S Empregos LTDA',
      description: 'Conheça a J&S Empregos, sua atuação em RH.',
      h1: 'Sobre a J&S Empregos',
      intro: 'Conheça a J&S Empregos.',
      image: '/images/brand/og-image.jpg',
    },
    [],
    [],
    [],
  );

  assert.match(html, /rel="canonical" href="https:\/\/jsempregos\.com\.br\/sobre\/"/);
  assert.match(html, /<meta data-seo="1" name="description" content="Conheça a J&amp;S Empregos, sua atuação em RH\.">/);

  // CEO real (foto original do cliente + declaração validada pelo proprietário).
  assert.match(html, /<h2>Palavra do CEO<\/h2>/);
  assert.match(html, /<img src="\/images\/sobre\/ceo\.png" alt="José — CEO"/);
  assert.match(html, /Com a implementação de uma metodologia de trabalho/);
  assert.match(html, /CEO — J&amp;S Empregos LTDA/);

  // Como Trabalhamos (seis etapas do portfólio do cliente).
  assert.match(html, /<h2>Como Trabalhamos<\/h2>/);
  assert.match(html, /Entendimento das necessidades/);
  assert.match(html, /Acompanhamento do processo/);
  assert.match(html, /<h2>Cobertura Regional<\/h2>/);
  assert.match(html, /Sede em Poá\/SP/);

  // Google: os três botões abrem a ficha J&S EMPREGOS confirmada, sem nota.
  assert.match(html, /<h2 id="google-reputation-title"[^>]*>Sua opinião é importante para nós<\/h2>/);
  assert.match(html, /<strong>J&amp;S Empregos LTDA<\/strong>/);
  assert.match(html, /<a href="https:\/\/www\.google\.com\/maps\?cid=1433346103258921310" target="_blank" rel="noopener noreferrer"[^>]*>Avalie-nos no Google<\/a>/);
  assert.match(html, /<a href="https:\/\/www\.google\.com\/maps\?cid=1433346103258921310" target="_blank" rel="noopener noreferrer"[^>]*>Ver avaliações no Google<\/a>/);
  assert.match(html, /<a href="https:\/\/www\.google\.com\/maps\?cid=1433346103258921310" target="_blank" rel="noopener noreferrer"[^>]*>Ver no Google Maps<\/a>/);
  assert.doesNotMatch(html, /ChIJ77ON9H57zpQRECALWtQjDUE|maps\/search\/\?api=1/);
  assert.match(html, /Os botões abrem a ficha pública da empresa no Google Maps\./);
  assert.match(html, /selecione “Avaliar” para escrever ou “Avaliações” para ler/);
  assert.match(html, /Nenhuma nota é exibida sem fonte oficial\./);
  assert.doesNotMatch(html, /Prévia do componente/);
  assert.doesNotMatch(html, /\b[1-5][.,][0-9]\s*\/\s*5\b/);
});

test('prerendered /vagas keeps real listing content in #root without locking body scroll', () => {
  const html = injectHtml(
    '<!doctype html><html><head></head><body><div id="root"></div></body></html>',
    {
      kind: 'static',
      path: '/vagas',
      name: 'Vagas de emprego',
      title: 'Vagas de emprego | J&S Empregos LTDA',
      description: 'Oportunidades publicadas pela J&S Empregos.',
      h1: 'Vagas de emprego',
      intro: 'Encontre oportunidades publicadas pela J&S Empregos.',
      image: '/images/brand/og-image.jpg',
    },
    [],
    [{ slug: 'assistente-administrativo-poa', title: 'Assistente administrativo em Poá' }],
    [],
  );

  assert.match(html, /<div id="root" class="no-js"><main id="seo-prerendered"/);
  assert.match(html, /<h1>Vagas de emprego<\/h1>/);
  assert.match(html, /<h2>Oportunidades publicadas<\/h2>/);
  assert.match(html, /href="\/vagas\/assistente-administrativo-poa\/"/);
  assert.doesNotMatch(html, /<body[^>]*overflow:\s*hidden/);
  assert.doesNotMatch(html, /<div id="root"[^>]*>\s*<div class="fixed inset-0/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
});

test('prerendered /cursos prefers a published course over a same-slug concept', () => {
  const html = renderBody(
    {
      kind: 'static',
      path: '/cursos',
      name: 'Cursos e qualificação',
      title: 'Cursos | J&S Empregos LTDA',
      description: 'Formações publicadas.',
      h1: 'Cursos e qualificação',
      intro: 'Formações publicadas.',
    },
    [],
    [],
    [],
    [{ slug: 'portaria-e-atendimento', title: 'Portaria profissional', summary: 'Oferta publicada.' }],
  );

  assert.match(html, /<h2>Formações publicadas<\/h2>/);
  assert.match(html, /href="\/cursos\/portaria-e-atendimento\/"[^>]*>Portaria profissional<\/a>/);
  assert.doesNotMatch(html, /<h2>Em preparação<\/h2>[\s\S]*Portaria e Atendimento/);
});
