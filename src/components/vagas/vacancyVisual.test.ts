import { describe, expect, it } from 'vitest';
import { resolveVacancyVisual } from './vacancyVisual';

describe('resolveVacancyVisual', () => {
  it('prioriza a imagem autorizada da vaga', () => {
    expect(
      resolveVacancyVisual({
        title: 'Analista administrativo',
        jobImageUrl: 'https://cdn.example/job.webp',
        companyLogoUrl: 'https://cdn.example/company.webp',
      }),
    ).toMatchObject({
      kind: 'job-image',
      imageUrl: 'https://cdn.example/job.webp',
    });
  });

  it('usa o logo real quando a vaga não possui imagem', () => {
    expect(
      resolveVacancyVisual({
        title: 'Analista administrativo',
        companyLogoUrl: 'https://cdn.example/company.webp',
      }),
    ).toMatchObject({
      kind: 'company-logo',
      imageUrl: 'https://cdn.example/company.webp',
    });
  });

  it('gera identidade institucional sem inventar fotografia ou empresa', () => {
    expect(
      resolveVacancyVisual({ title: 'Auxiliar administrativo' }),
    ).toMatchObject({
      kind: 'institutional',
      category: 'administrativo',
      imageUrl: null,
    });
  });

  it('mantém identidade neutra quando a divulgação é reservada', () => {
    expect(
      resolveVacancyVisual({
        title: 'Pessoa desenvolvedora',
        confidential: true,
        jobImageUrl: 'https://cdn.example/job.webp',
        companyLogoUrl: 'https://cdn.example/company.webp',
      }),
    ).toMatchObject({
      kind: 'confidential',
      imageUrl: null,
      companyLabel: 'Empresa confidencial',
    });
  });

  it('usa fotografia de categoria apenas quando existe acervo real, marcada como ilustrativa', () => {
    expect(
      resolveVacancyVisual({ title: 'Auxiliar de limpeza' }),
    ).toMatchObject({
      kind: 'category-photo',
      category: 'facilities',
      imageUrl: '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp',
      illustrative: true,
    });
  });

  it('aplica fotografia específica do slug sem marcá-la como ilustrativa', () => {
    expect(
      resolveVacancyVisual({
        title: 'Auxiliar de Laminação',
        slug: 'auxiliar-de-laminacao',
      }),
    ).toMatchObject({
      kind: 'category-photo',
      imageUrl:
        '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
      illustrative: false,
    });
  });

  it('omite o logo quando o uso da marca não está autorizado', () => {
    expect(
      resolveVacancyVisual({
        title: 'Analista administrativo',
        companyLogoUrl: 'https://cdn.example/company.webp',
        companyLogoAuthorized: false,
      }),
    ).toMatchObject({ kind: 'institutional', imageUrl: null });
  });

  it('nunca escolhe foto de profissão diferente por semelhança de texto', () => {
    expect(
      resolveVacancyVisual({ title: 'Pessoa desenvolvedora backend' }),
    ).toMatchObject({ kind: 'institutional', imageUrl: null });
  });
});
