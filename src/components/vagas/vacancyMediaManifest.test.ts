import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { VACANCY_MEDIA_MANIFEST } from './vacancyMediaManifest';
import { inferVacancyCategory, resolveVacancyMedia } from './vacancyVisual';

const purposes = ['card', 'hero', 'sidebar', 'insider'] as const;
const jobSpecificSlugs = [
  { title: 'Consultor de vendas', slug: 'consultor-de-vendas-hibrido' },
  { title: 'Analista de sistemas', slug: 'analista-de-sistemas-sr' },
  { title: 'Desenvolvedor React', slug: 'desenvolvedor-react' },
  { title: 'Auxiliar de expedição', slug: 'auxiliar-de-expedicao' },
];

function expectedPhoto(
  slug: string,
  title: string,
  purpose: (typeof purposes)[number],
) {
  const approved = VACANCY_MEDIA_MANIFEST.filter(
    (photo) => photo.approvedForPublication && photo.purposes.includes(purpose),
  );
  const bySlug = approved.filter((photo) => photo.slugs?.includes(slug));
  return (
    bySlug.find((photo) =>
      photo.src.toLowerCase().includes(`/${slug}/`.toLowerCase()),
    ) ??
    bySlug[0] ??
    approved.find(
      (photo) => photo.categoryFallback === inferVacancyCategory(title),
    ) ??
    null
  );
}

function expectPhotoFile(photo: NonNullable<ReturnType<typeof expectedPhoto>>) {
  expect(photo.approvedForPublication).toBe(true);
  expect(
    existsSync(path.join(process.cwd(), 'public', photo.src.replace(/^\//, ''))),
  ).toBe(true);
}

describe('acervo editorial de vagas', () => {
  it.each(jobSpecificSlugs)('uses the approved job-specific package for $slug', (vacancy) => {
    for (const purpose of purposes) {
      const media = resolveVacancyMedia(vacancy, purpose);
      const expected = expectedPhoto(vacancy.slug, vacancy.title, purpose);
      if (!expected) {
        expect(media).toBeNull();
        continue;
      }
      expect(media?.imageUrl).toBe(expected.src);
      expect(media?.altText).toBe(expected.alt);
      expectPhotoFile(expected);
    }
  });

  it.each([
    { title: 'Assistente administrativo', slug: 'assistente-administrativo-remoto' },
    { title: 'Auxiliar administrativo', slug: 'auxiliar-administrativo' },
    { title: 'Assistente de compras', slug: 'assistente-de-compras' },
  ])('seleciona os derivados aprovados para $slug', (vacancy) => {
    for (const purpose of purposes) {
      const expected = expectedPhoto(vacancy.slug, vacancy.title, purpose);
      const media = resolveVacancyMedia(vacancy, purpose);
      if (!expected) {
        expect(media).toBeNull();
        continue;
      }
      expect(media).toMatchObject({
        imageUrl: expected.src,
        altText: expected.alt,
        width: expected.width,
        height: expected.height,
        objectPosition: expect.any(String),
        illustrative: true,
        approvedForPublication: true,
      });
      expectPhotoFile(expected);
    }
  });

  it('não usa URL de asset como se fosse mídia própria de um slug diferente', () => {
    const vacancy = {
      title: 'Assistente administrativo',
      slug: 'assistente-administrativo-remoto-outra-empresa',
      jobImageUrl: '/images/vagas/administrativo/card-administrativo.webp',
    };
    for (const purpose of purposes) {
      const media = resolveVacancyMedia(vacancy, purpose);
      const expected = expectedPhoto(vacancy.slug, vacancy.title, purpose);
      expect(media?.kind).toBe(expected ? 'category-photo' : undefined);
      expect(media?.imageUrl).toBe(expected?.src);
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
      const media = resolveVacancyMedia(vacancy, purpose);
      const expected = expectedPhoto('', vacancy.title, purpose);
      expect(media?.imageUrl).toBe(expected?.src);
      expect(media?.imageUrl).not.toBe(vacancy.jobImageUrl);
      expect(media?.imageUrl).not.toBe(vacancy.companyLogoUrl);
      if (expected) expectPhotoFile(expected);
    }
  });

  it('confere a allowlist mesmo com separadores codificados em caminho de bucket', () => {
    const jobImageUrl =
      'https://cdn.example/storage/acervo/images/administrativo%2Ftemporario%2F..%2Fcard-administrativo.webp?raw=1';
    const ajudanteExpected = expectedPhoto('ajudante-geral', 'Ajudante geral', 'hero');
    const ajudante = resolveVacancyMedia(
      { title: 'Ajudante geral', slug: 'ajudante-geral', jobImageUrl },
      'hero',
    );
    expect(ajudante?.imageUrl).toBe(ajudanteExpected?.src);
    expect(ajudante?.imageUrl).not.toBe(jobImageUrl);
    if (ajudanteExpected) expectPhotoFile(ajudanteExpected);

    const auxiliarExpected = expectedPhoto(
      'auxiliar-administrativo',
      'Auxiliar administrativo',
      'hero',
    );
    const auxiliar = resolveVacancyMedia(
      {
        title: 'Auxiliar administrativo',
        slug: 'auxiliar-administrativo',
        jobImageUrl,
      },
      'hero',
    );
    expect(auxiliar?.imageUrl).toBe(auxiliarExpected?.src);
    expect(auxiliar?.imageUrl).not.toBe(jobImageUrl);
    if (auxiliarExpected) expectPhotoFile(auxiliarExpected);
  });

  it('usa imagens distintas no card e hero de laminação', () => {
    const vacancy = {
      title: 'Auxiliar de Laminação',
      slug: 'auxiliar-de-laminacao-poa',
    };
    const card = expectedPhoto(vacancy.slug, vacancy.title, 'card');
    const hero = expectedPhoto(vacancy.slug, vacancy.title, 'hero');
    expect(resolveVacancyMedia(vacancy, 'card')).toMatchObject({
      imageUrl: card?.src,
      width: card?.width,
      height: card?.height,
    });
    expect(resolveVacancyMedia(vacancy, 'hero')).toMatchObject({
      imageUrl: hero?.src,
      width: hero?.width,
      height: hero?.height,
    });
    if (card) expectPhotoFile(card);
    if (hero) expectPhotoFile(hero);
    const insider = expectedPhoto(vacancy.slug, vacancy.title, 'insider');
    expect(resolveVacancyMedia(vacancy, 'insider')?.imageUrl).toBe(insider?.src);
    if (insider) expectPhotoFile(insider);
  });
});
