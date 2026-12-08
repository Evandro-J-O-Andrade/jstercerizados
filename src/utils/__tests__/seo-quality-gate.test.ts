import { validateSeoQuality } from '../seo-quality-gate';

describe('seo-quality-gate', () => {
  it('passes valid SEO content', () => {
    const result = validateSeoQuality({
      title: 'Recrutamento e Seleção em Arujá | J&S Empregos',
      description:
        'Soluções em Recursos Humanos para empresas de Arujá. Conheça nossos processos de recrutamento e seleção.',
      slug: 'recrutamento-e-selecao-aruja-sp',
      canonicalUrl: '/servicos/recrutamento-e-selecao/aruja-sp',
      imageUrl: '/images/servico.jpg',
      imageAlt: 'Equipe de recrutamento em Arujá',
      isPublic: true,
      hasRealData: true,
    });
    expect(result.overall).toBe('PASS');
    expect(result.errorCount).toBe(0);
  });

  it('detects missing title', () => {
    const result = validateSeoQuality({
      title: '',
      description:
        'Descrição válida com mais de cinquenta caracteres para passar.',
      slug: 'test-slug',
    });
    expect(result.overall).toBe('ERROR');
    expect(
      result.issues.some((i) => i.field === 'title' && i.status === 'ERROR'),
    ).toBe(true);
  });

  it('detects placeholder content', () => {
    const result = validateSeoQuality({
      title: 'Lorem ipsum dolor sit amet',
      description:
        'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod.',
      slug: 'test-slug',
    });
    expect(result.overall).toBe('ERROR');
    expect(result.issues.some((i) => i.field === 'content')).toBe(true);
  });

  it('detects invalid slug', () => {
    const result = validateSeoQuality({
      title: 'Título válido para teste',
      description:
        'Descrição válida com mais de cinquenta caracteres para passar no gate.',
      slug: 'Slug Inválido!',
    });
    expect(result.overall).toBe('ERROR');
  });

  it('detects canonical with fragment', () => {
    const result = validateSeoQuality({
      title: 'Título válido para teste',
      description:
        'Descrição válida com mais de cinquenta caracteres para passar no gate.',
      slug: 'test-slug',
      canonicalUrl: '/servicos/test#orcamento',
    });
    expect(result.overall).toBe('ERROR');
    expect(
      result.issues.some(
        (i) => i.field === 'canonicalUrl' && i.status === 'ERROR',
      ),
    ).toBe(true);
  });

  it('detects missing image ALT', () => {
    const result = validateSeoQuality({
      title: 'Título válido para teste',
      description:
        'Descrição válida com mais de cinquenta caracteres para passar no gate.',
      slug: 'test-slug',
      imageUrl: '/images/test.jpg',
    });
    expect(
      result.issues.some(
        (i) => i.field === 'imageAlt' && i.status === 'WARNING',
      ),
    ).toBe(true);
  });

  it('blocks private content', () => {
    const result = validateSeoQuality({
      title: 'Título válido para teste',
      description:
        'Descrição válida com mais de cinquenta caracteres para passar no gate.',
      slug: 'test-slug',
      isPublic: false,
    });
    expect(result.overall).toBe('ERROR');
  });

  it('blocks mock data', () => {
    const result = validateSeoQuality({
      title: 'Título válido para teste',
      description:
        'Descrição válida com mais de cinquenta caracteres para passar no gate.',
      slug: 'test-slug',
      hasRealData: false,
    });
    expect(result.overall).toBe('ERROR');
  });

  it('warns on forbidden commercial phrases', () => {
    const result = validateSeoQuality({
      title: 'Melhor do mercado em recrutamento',
      description:
        'Somos o melhor do mercado e garantimos 100% de sucesso para sua empresa com nossos serviços.',
      slug: 'test-slug',
    });
    expect(
      result.issues.some(
        (i) => i.field === 'content' && i.status === 'WARNING',
      ),
    ).toBe(true);
  });
});
