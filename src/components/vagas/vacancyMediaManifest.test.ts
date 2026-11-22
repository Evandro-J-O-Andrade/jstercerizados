import { describe, expect, it } from 'vitest';
import { resolveVacancyMedia } from './vacancyVisual';

const purposes = ['card', 'hero', 'sidebar', 'insider'] as const;
const previouslyBlockedSlugs = [
  { title: 'Consultor de vendas', slug: 'consultor-de-vendas-hibrido' },
  { title: 'Analista de sistemas', slug: 'analista-de-sistemas-sr' },
  { title: 'Desenvolvedor React', slug: 'desenvolvedor-react' },
  { title: 'Auxiliar de expedição', slug: 'auxiliar-de-expedicao' },
];

describe('acervo editorial de vagas', () => {
  it.each(previouslyBlockedSlugs)('permanece bloqueada: não resolve foto da categoria para $slug', (vacancy) => {
    for (const purpose of purposes) {
      const media = resolveVacancyMedia(vacancy, purpose);
      expect(media).toBeNull();
    }
  });

  it.each([
    { title: 'Assistente administrativo', slug: 'assistente-administrativo-remoto' },
    { title: 'Auxiliar administrativo', slug: 'auxiliar-administrativo' },
    { title: 'Assistente de compras', slug: 'assistente-de-compras' },
  ])('seleciona os derivados aprovados para $slug', (vacancy) => {
    for (const [purpose, filename, width, height] of [
      ['card', 'card', 640, 480],
      ['hero', 'banner', 1600, 630],
      ['sidebar', 'sidebar', 520, 680],
    ] as const) {
      expect(resolveVacancyMedia(vacancy, purpose)).toMatchObject({
        imageUrl: `/images/vagas/administrativo/${filename}-administrativo.webp`,
        altText: expect.stringContaining('Ilustração'),
        width,
        height,
        objectPosition: expect.any(String),
        illustrative: true,
        approvedForPublication: true,
      });
    }
    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
  });

  it('restringe a fotografia administrativa aos slugs permitidos', () => {
    const vacancy = {
      title: 'Assistente administrativo',
      slug: 'assistente-administrativo-remoto-outra-empresa',
      jobImageUrl: '/images/vagas/administrativo/card-administrativo.webp',
    };
    for (const purpose of purposes) {
      expect(resolveVacancyMedia(vacancy, purpose)).toBeNull();
    }
  });

  it.each(
    ['atendimento', 'tecnologia', 'logistica'].flatMap((category) =>
      ['card', 'banner', 'sidebar', 'insider-01', 'insider-02'].map(
        (file) => `${category}/${file}-${category}.webp`,
      ),
    ),
  )('bloqueia a prévia %s também sob prefixos de CDN e bucket', (path) => {
    const vacancy = {
      title: 'Profissional',
      jobImageUrl: `https://cdn.example/acervo/images/${path}?width=1600`,
      companyLogoUrl: `https://bucket.example/storage/v1/object/public/kit/${path}`,
      jobImageApprovedForPublication: true,
    };

    for (const purpose of purposes) {
      expect(resolveVacancyMedia(vacancy, purpose)).toBeNull();
    }
  });

  it('confere a allowlist mesmo com separadores codificados em caminho de bucket', () => {
    const jobImageUrl =
      'https://cdn.example/storage/acervo/images/administrativo%2Ftemporario%2F..%2Fcard-administrativo.webp?raw=1';
    expect(
      resolveVacancyMedia(
        { title: 'Ajudante geral', slug: 'ajudante-geral', jobImageUrl },
        'hero',
      ),
    ).toMatchObject({
      imageUrl: '/images/vagas/administrativo/banner-administrativo.webp',
      illustrative: true,
    });
    expect(
      resolveVacancyMedia(
        {
          title: 'Auxiliar administrativo',
          slug: 'auxiliar-administrativo',
          jobImageUrl,
        },
        'hero',
      ),
    ).toMatchObject({
      imageUrl: '/images/vagas/administrativo/banner-administrativo.webp',
      illustrative: true,
    });
  });

  it('usa imagens distintas no card e hero de laminação', () => {
    const vacancy = {
      title: 'Auxiliar de Laminação',
      slug: 'auxiliar-de-laminacao-poa',
    };
    expect(resolveVacancyMedia(vacancy, 'card')).toMatchObject({
      imageUrl: '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
      width: 800,
      height: 800,
    });
    expect(resolveVacancyMedia(vacancy, 'hero')).toMatchObject({
      imageUrl: '/images/vagas/auxiliar-de-laminacao/banner-auxiliar-de-laminacao.webp',
      width: 2172,
      height: 724,
    });
    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
  });
});
