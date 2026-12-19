import { describe, expect, it } from 'vitest';
import { VACANCY_MEDIA_MANIFEST } from './vacancyMediaManifest';
import {
  inferVacancyCategory,
  resolveVacancyMedia,
  resolveVacancyVisual,
} from './vacancyVisual';

function expectedPhoto(
  slug: string | undefined,
  title: string,
  purpose: 'card' | 'hero' | 'sidebar' | 'insider',
) {
  const approved = VACANCY_MEDIA_MANIFEST.filter(
    (photo) => photo.approvedForPublication && photo.purposes.includes(purpose),
  );
  const bySlug = slug
    ? approved.filter((photo) => photo.slugs?.includes(slug))
    : [];
  return (
    bySlug.find((photo) => photo.src.toLowerCase().includes(`/${slug}/`)) ??
    bySlug[0] ??
    approved.find(
      (photo) => photo.categoryFallback === inferVacancyCategory(title),
    ) ??
    null
  );
}

describe('resolveVacancyVisual', () => {
  it.each(['Mecânico industrial', 'Eletricista industrial', 'Pintor industrial'])(
    'não atribui a foto de laminação a %s', (title) => {
      const card = resolveVacancyMedia({ title }, 'card');
      const hero = resolveVacancyMedia({ title }, 'hero');
      expect(card?.imageUrl).not.toContain('laminacao');
      expect(hero?.imageUrl).not.toContain('laminacao');
      expect(card).not.toBeNull();
      expect(hero).not.toBeNull();
    },
  );
  it('não usa o logotipo da empresa como fotografia principal do card ou hero', () => {
    const vaga = { title: 'Desenvolvedor React', companyLogoUrl: 'https://cdn.example/logo.webp' };
    expect(resolveVacancyMedia(vaga, 'card')).toBeNull();
    expect(resolveVacancyMedia(vaga, 'hero')).toBeNull();
    expect(resolveVacancyMedia({ ...vaga, jobImageUrl: vaga.companyLogoUrl }, 'hero')).toBeNull();
  });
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

  it('usa identidade institucional quando a vaga não possui fotografia', () => {
    expect(
      resolveVacancyVisual({
        title: 'Analista administrativo',
        companyLogoUrl: 'https://cdn.example/company.webp',
      }),
    ).toMatchObject({
      kind: 'institutional',
      imageUrl: null,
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

  it('vaga reservada usa apenas fotografia de categoria, nunca mídia da vaga ou logo', () => {
    const visual = resolveVacancyVisual({
      title: 'Auxiliar de Limpeza',
      confidential: true,
      jobImageUrl: 'https://cdn.example/cartaz-da-empresa.jpeg',
      companyLogoUrl: 'https://cdn.example/logo-empresa.webp',
    });

    expect(visual.kind).toBe('confidential');
    expect(visual.imageUrl).toBe(
      '/images/vagas/facilities-limpeza/hero-facilities-limpeza.webp',
    );
    expect(visual.illustrative).toBe(true);
    expect(visual.altText).not.toContain('Auxiliar de Limpeza');
    expect(visual.imageUrl).not.toContain('cdn.example');
  });

  it('usa fotografia de categoria apenas quando existe acervo real, marcada como ilustrativa', () => {
    expect(
      resolveVacancyVisual({ title: 'Auxiliar de limpeza' }),
    ).toMatchObject({
      kind: 'category-photo',
      category: 'facilities',
      imageUrl: '/images/vagas/facilities-limpeza/hero-facilities-limpeza.webp',
      illustrative: true,
    });
  });

  it('usa a fotografia do slug publicado, marcada como acervo ilustrativo', () => {
    const slug = 'auxiliar-de-laminacao-poa-2026-11';
    const expected = expectedPhoto(slug, 'Auxiliar de Laminação', 'hero');
    expect(
      resolveVacancyVisual({
        title: 'Auxiliar de Laminação',
        slug,
      }),
    ).toMatchObject({
      kind: 'category-photo',
      imageUrl: expected?.src,
      illustrative: true,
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

  it('usa mídia real publicável da vaga antes da fotografia ilustrativa', () => {
    const vacancy = {
      title: 'Auxiliar administrativo',
      slug: 'auxiliar-administrativo',
      jobImageUrl: 'https://cdn.example/job.webp',
      jobImageApprovedForPublication: true,
      jobImageWidth: 960,
      jobImageHeight: 540,
    };

    expect(resolveVacancyMedia(vacancy, 'hero')).toMatchObject({
      imageUrl: 'https://cdn.example/job.webp',
      width: 960,
      height: 540,
      illustrative: false,
      approvedForPublication: true,
    });

    const expectedInsider = expectedPhoto(
      vacancy.slug,
      vacancy.title,
      'insider',
    );
    expect(resolveVacancyMedia(vacancy, 'insider')).toMatchObject({
      imageUrl: expectedInsider?.src,
      illustrative: true,
    });
  });

  it('reserva mídia própria legada sem finalidade ao hero', () => {
    const vacancy = {
      title: 'Auxiliar administrativo',
      slug: 'auxiliar-administrativo',
      jobImageUrl: 'https://cdn.example/job.webp',
    };

    expect(resolveVacancyMedia(vacancy, 'hero')?.imageUrl).toBe(vacancy.jobImageUrl);
    expect(resolveVacancyMedia(vacancy, 'card')?.imageUrl).toBe(
      expectedPhoto(vacancy.slug, vacancy.title, 'card')?.src,
    );
    expect(resolveVacancyMedia(vacancy, 'sidebar')?.imageUrl).toBe(
      expectedPhoto(vacancy.slug, vacancy.title, 'sidebar')?.src,
    );
  });

  it.each(['card', 'sidebar', 'insider'] as const)(
    'usa mídia própria com finalidade explícita apenas em %s',
    (purpose) => {
      const vacancy = {
        title: 'Auxiliar administrativo',
        slug: 'auxiliar-administrativo',
        jobImageUrl: 'https://cdn.example/job.webp',
        jobImagePurpose: purpose,
      };

      expect(resolveVacancyMedia(vacancy, purpose)?.imageUrl).toBe(vacancy.jobImageUrl);
      expect(resolveVacancyMedia(vacancy, 'hero')?.imageUrl).toBe(
      expectedPhoto(vacancy.slug, vacancy.title, 'hero')?.src,
      );
    expect(resolveVacancyMedia(vacancy, 'insider')?.imageUrl).toBe(
      purpose === 'insider'
        ? vacancy.jobImageUrl
        : expectedPhoto(vacancy.slug, vacancy.title, 'insider')?.src,
    );
    },
  );

  it('omite mídia Insider que também é o logo no hero', () => {
    const url = 'https://cdn.example/logo.webp';
    const vacancy = {
      title: 'Desenvolvedor React',
      jobImageUrl: url,
      jobImagePurpose: 'insider' as const,
      companyLogoUrl: url,
    };

    expect(resolveVacancyMedia(vacancy, 'hero')).toBeNull();
    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
  });

  it('omite a mesma imagem do Insider em URL relativa e URL canônica', () => {
    const vacancy = {
      title: 'Desenvolvedor React',
      jobImageUrl: '/images/clientes/%4Cogo.webp?width=960#foto',
      jobImagePurpose: 'insider' as const,
      companyLogoUrl: 'https://jsempregos.com.br/images/clientes/Logo.webp?v=2',
    };

    expect(resolveVacancyMedia(vacancy, 'hero')).toBeNull();
    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
  });

  it('mantém o Insider quando o mesmo pathname vem de outro domínio externo', () => {
    const vacancy = {
      title: 'Desenvolvedor React',
      jobImageUrl: 'https://cdn-a.example/images/foto.webp',
      jobImagePurpose: 'insider' as const,
      companyLogoUrl: 'https://cdn-b.example/images/foto.webp',
    };

    expect(resolveVacancyMedia(vacancy, 'hero')).toBeNull();
    expect(resolveVacancyMedia(vacancy, 'insider')?.imageUrl).toBe(
      vacancy.jobImageUrl,
    );
  });

  it('oculta a imagem da vaga marcada como não publicável', () => {
    const vacancy = {
      title: 'Assistente administrativo',
      slug: 'assistente-administrativo-remoto',
      jobImageUrl: 'https://cdn.example/revisao.webp',
      jobImageApprovedForPublication: false,
    };

    expect(resolveVacancyMedia(vacancy, 'hero')).toMatchObject({
      imageUrl: expectedPhoto(vacancy.slug, vacancy.title, 'hero')?.src,
      illustrative: true,
    });
    expect(resolveVacancyMedia(vacancy, 'insider')?.imageUrl).toBe(
      expectedPhoto(vacancy.slug, vacancy.title, 'insider')?.src,
    );
  });

  it('impede que uma prévia bloqueada seja publicada como imagem ou logo', () => {
    const slug = 'consultor-de-vendas-hibrido';
    const expected = expectedPhoto(slug, 'Consultor de vendas', 'hero');
    const vacancy = {
      title: 'Consultor de vendas',
      slug,
      jobImageUrl:
        'https://cdn.example/images/vagas/atendimento/banner-atendimento.webp?size=1200',
      jobImageApprovedForPublication: true,
      companyLogoUrl: '/images/vagas/atendimento/card-atendimento.webp',
    };

    const media = resolveVacancyMedia(vacancy, 'hero');
    // A URL de prévia não é reutilizada. A foto específica vem da allowlist
    // aprovada para este slug e possui identidade editorial independente.
    expect(media?.imageUrl).not.toBe('https://cdn.example/images/vagas/atendimento/banner-atendimento.webp?size=1200');
    expect(media?.imageUrl).toBe(expected?.src);
    expect(resolveVacancyVisual(vacancy)).toMatchObject({
      kind: 'category-photo',
      imageUrl: expected?.src,
      illustrative: true,
    });
  });

  it('impede fotos empresariais, mantendo mídia ilustrativa autorizada em vaga confidencial', () => {
    const vacancy = {
      title: 'Assistente de compras',
      slug: 'assistente-de-compras',
      confidential: true,
      companyName: 'Empresa privada',
      jobImageUrl: 'https://cdn.example/job.webp',
      jobImageApprovedForPublication: true,
      companyLogoUrl: 'https://cdn.example/company.webp',
    };

    for (const purpose of ['card', 'hero', 'sidebar'] as const) {
      const media = resolveVacancyMedia(vacancy, purpose);
      expect(media?.imageUrl).toBe(
        expectedPhoto(vacancy.slug, vacancy.title, purpose)?.src,
      );
      expect(media?.illustrative).toBe(true);
      expect(media?.altText).not.toContain('Empresa privada');
    }
    const insider = resolveVacancyMedia(vacancy, 'insider');
    expect(insider?.imageUrl).toBe(
      expectedPhoto(vacancy.slug, vacancy.title, 'insider')?.src,
    );
    expect(insider?.illustrative).toBe(true);
    expect(insider?.altText).not.toContain('Empresa privada');
  });
});
