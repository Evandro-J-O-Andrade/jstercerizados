/**
 * Testes de aceitação da navegação pública consolidada.
 *
 * Cobrem o contrato do catálogo único (é dele que navbar, menu inferior e rodapé
 * leem) e o comportamento de destaque de rota. O objetivo é impedir duas
 * regressões conhecidas deste projeto: arrays de URLs concorrentes entre
 * componentes e link para página inexistente.
 */
import { describe, expect, it } from 'vitest';

import {
  PUBLIC_BOTTOM_NAV,
  PUBLIC_DRAWER_SECTIONS,
  PUBLIC_FOOTER_COLUMNS,
  PUBLIC_LEGAL_LINKS,
  PUBLIC_PRIMARY_ACTIONS,
  PUBLIC_PRIMARY_NAV,
  isActivePath,
} from '@/config/publicNavigation';

/**
 * Rotas realmente montadas em `src/App.tsx`. Se um destino do catálogo não
 * estiver aqui, o link cai no catch-all do SPA (soft-404) — o que este teste
 * proíbe de propósito.
 */
const ROTAS_IMPLEMENTADAS = [
  '/',
  '/vagas',
  '/servicos',
  '/empresas',
  '/empresas/divulgar-vaga',
  '/empresas/conteudos',
  '/candidatos',
  '/clientes',
  '/parceiros',
  '/fornecedores',
  '/trabalhe-conosco',
  '/processo-seletivo',
  '/contato',
  '/suporte',
  '/faq',
  '/sobre',
  '/blog',
  '/noticias',
  '/cursos',
  '/privacidade',
  '/termos',
  '/login',
  '/entrar',
  '/servicos/recrutamento-selecao',
  '/servicos/terceirizacao',
  '/servicos/facilities',
  // Slugs abaixo conferidos contra o catálogo real de serviços
  // (public/sitemap-servicos.xml, gerado a partir do Supabase). `/servicos/:slug`
  // resolve em App.tsx, mas o destino só é válido se o serviço existir de fato.
  '/servicos/assessoria-rh',
  '/servicos/mao-de-obra-temporaria',
  '/servicos/mao-de-obra-efetiva',
  '/servicos/jardinagem',
];

/** Compara o caminho da rota sem query/fragmento e sem diferenciar a barra canônica. */
const pathOf = (href: string) => {
  const pathname = href.split(/[?#]/, 1)[0] || '/';
  return pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
};

function todosOsItens() {
  const itens = [
    ...PUBLIC_PRIMARY_NAV,
    ...PUBLIC_PRIMARY_NAV.flatMap((item) => item.children ?? []),
    ...PUBLIC_BOTTOM_NAV,
    ...PUBLIC_DRAWER_SECTIONS.flatMap((section) => section.items),
    ...PUBLIC_FOOTER_COLUMNS.flatMap((column) => column.items),
    ...PUBLIC_LEGAL_LINKS,
  ];
  return itens;
}

describe('catálogo único de navegação pública', () => {
  it('navbar desktop tem os sete destinos aprovados (Contato incluído)', () => {
    expect(PUBLIC_PRIMARY_NAV.map((item) => item.label)).toEqual([
      'Início',
      'Vagas',
      'Serviços',
      'Empresas',
      'Cursos',
      'Conteúdos',
      'Contato',
    ]);
  });

  it('menu inferior tem quatro destinos comerciais (o quinto item é o atalho Menu)', () => {
    expect(PUBLIC_BOTTOM_NAV.map((item) => item.href)).toEqual([
      '/',
      '/vagas/',
      '/servicos',
      '/cursos',
    ]);
  });

  it('rodapé tem as cinco colunas aprovadas', () => {
    expect(PUBLIC_FOOTER_COLUMNS.map((column) => column.title)).toEqual([
      'Institucional',
      'Soluções',
      'Carreira',
      'Conteúdos',
      'Atendimento',
    ]);
  });

  it('nenhum destino aponta para rota inexistente', () => {
    const quebrados = todosOsItens().filter(
      (item) =>
        !item.href.startsWith('http') &&
        !ROTAS_IMPLEMENTADAS.includes(pathOf(item.href)),
    );
    expect(quebrados.map((item) => `${item.label} -> ${item.href}`)).toEqual(
      [],
    );
  });

  it('WhatsApp usa o canal externo oficial, separado da página de contato', () => {
    const whatsappLinks = todosOsItens().filter(
      (item) => item.label === 'WhatsApp',
    );
    expect(whatsappLinks.length).toBeGreaterThan(0);
    expect(
      whatsappLinks.every((item) =>
        item.href.startsWith('https://wa.me/5511968380592'),
      ),
    ).toBe(true);
  });

  it('links legais permanecem no rodapé', () => {
    expect(PUBLIC_LEGAL_LINKS.map((link) => link.href)).toEqual([
      '/privacidade',
      '/termos',
    ]);
  });

  it('ações primárias comerciais existem e são válidas', () => {
    expect(PUBLIC_PRIMARY_ACTIONS.cadastrarCurriculo).toBe('/trabalhe-conosco');
    expect(PUBLIC_PRIMARY_ACTIONS.divulgarVaga).toBe('/empresas/divulgar-vaga');
  });

  it('os cinco destinos comerciais têm submenu completo', () => {
    const comSubmenu = PUBLIC_PRIMARY_NAV.filter(
      (item) => item.children?.length,
    );
    expect(comSubmenu.map((item) => item.label)).toEqual([
      'Vagas',
      'Serviços',
      'Empresas',
      'Conteúdos',
      'Contato',
    ]);
  });

  it('submenu de Vagas leva à candidatura e ao cadastro de currículo', () => {
    const vagas = PUBLIC_PRIMARY_NAV.find((item) => item.label === 'Vagas');
    expect(vagas?.children?.map((item) => item.href)).toEqual([
      '/vagas/',
      '/candidatos',
      '/trabalhe-conosco',
      '/processo-seletivo',
    ]);
  });

  it('submenu de Serviços cobre as linhas de negócio aprovadas', () => {
    const servicos = PUBLIC_PRIMARY_NAV.find(
      (item) => item.label === 'Serviços',
    );
    const hrefs = servicos?.children?.map((item) => item.href) ?? [];
    for (const destino of [
      '/servicos',
      '/servicos/assessoria-rh',
      '/servicos/recrutamento-selecao',
      '/servicos/mao-de-obra-temporaria',
      '/servicos/mao-de-obra-efetiva',
      '/servicos/facilities',
      '/servicos/jardinagem',
      '/servicos/terceirizacao',
    ]) {
      expect(hrefs).toContain(destino);
    }
  });

  it('Conteúdos para Empresas aparece uma única vez entre os submenus do navbar', () => {
    // O mesmo destino pode reaparecer no drawer e no rodapé (superfícies de
    // leitura distintas); o que não pode é o visitante achar que são dois
    // lugares diferentes dentro da mesma barra de navegação.
    const ocorrencias = PUBLIC_PRIMARY_NAV.flatMap(
      (item) => item.children ?? [],
    ).filter((item) => item.href === '/empresas/conteudos');
    expect(ocorrencias).toHaveLength(1);
  });

  it('rodapé cobre as linhas de negócio e os destinos de carreira exigidos', () => {
    const hrefs = PUBLIC_FOOTER_COLUMNS.flatMap((column) =>
      column.items.map((item) => item.href),
    );
    for (const destino of [
      '/servicos/assessoria-rh',
      '/servicos/mao-de-obra-temporaria',
      '/servicos/mao-de-obra-efetiva',
      '/servicos/facilities',
      '/servicos/jardinagem',
      '/servicos/terceirizacao',
      '/candidatos',
      '/processo-seletivo',
      '/cursos',
      '/entrar',
      '/empresas/conteudos',
    ]) {
      expect(hrefs).toContain(destino);
    }
  });

  it('nenhum destino usa href vazio ou âncora morta', () => {
    const vazios = todosOsItens().filter(
      (item) => item.href.trim() === '' || item.href === '#',
    );
    expect(vazios.map((item) => `${item.label} -> ${item.href}`)).toEqual([]);
  });
});

describe('destaque de rota ativa (isActivePath)', () => {
  it('marca rota exata', () => {
    expect(isActivePath('/vagas', '/vagas')).toBe(true);
    expect(isActivePath('/cursos', '/cursos')).toBe(true);
  });

  it('marca o pai para rotas filhas', () => {
    expect(isActivePath('/blog/meu-artigo', '/blog')).toBe(true);
    expect(isActivePath('/noticias/materia', '/noticias')).toBe(true);
    expect(isActivePath('/cursos/portaria', '/cursos')).toBe(true);
    expect(isActivePath('/servicos/facilities', '/servicos')).toBe(true);
  });

  it('marca o pai para rota filha que também tem item próprio (destaque hierárquico)', () => {
    // /empresas/conteudos aparece no submenu de Empresas e em Conteúdos. O pai
    // permanece aceso para orientar onde o visitante está; o item específico
    // também acende porque é o destino exato.
    expect(isActivePath('/empresas/conteudos', '/empresas')).toBe(true);
    expect(isActivePath('/empresas/conteudos', '/empresas/conteudos')).toBe(
      true,
    );
  });

  it('raiz só fica ativa na raiz', () => {
    expect(isActivePath('/', '/')).toBe(true);
    expect(isActivePath('/vagas', '/')).toBe(false);
  });

  it('destinos com filtro só acendem com o parâmetro presente', () => {
    expect(isActivePath('/blog', '/blog?categoria=RH')).toBe(false);
    expect(
      isActivePath(
        `/blog${globalThis.window?.location?.search ?? ''}`,
        '/blog?categoria=RH',
      ),
    ).toBe(false);
  });
});
