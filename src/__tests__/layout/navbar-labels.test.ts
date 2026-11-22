import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Regressão da navbar pública — três modos progressivos (2026-11-20).
 *
 * O modo é decidido pela LARGURA ÚTIL da barra (container query em
 * `src/styles/navbar-modes.css`), não por breakpoint de viewport —
 * exatamente o que causava o overflow e a alternância inconsistente:
 * metade dos itens trocava de rótulo em 1536 px e a outra metade usava uma
 * variante `@container-[...]` inválida no Tailwind v4, que nunca aplicava.
 *
 *   < 772 px  -> hamburger + drawer
 *   772+      -> compacto: ícones (aria-label + title) + CTAs compactos
 *   950+      -> completo: ícones + rótulos + CTAs com rótulos
 *
 * jsdom não computa Tailwind/container queries, então os testes travam o
 * contrato na fonte: uma única classe canônica por papel, sem breakpoints
 * de viewport concorrentes.
 */
const NAVBAR = resolve(process.cwd(), 'src/components/layout/Navbar.tsx');
const MODES = resolve(process.cwd(), 'src/styles/navbar-modes.css');
const fonte = readFileSync(NAVBAR, 'utf8');
const css = readFileSync(MODES, 'utf8');

describe('Navbar — modos progressivos por largura útil', () => {
  it('declara o container no ancestral dos elementos condicionados', () => {
    expect(fonte).toContain('jse-navbar-row');
    expect(css).toMatch(/\.jse-navbar-row\s*\{\s*container-type:\s*inline-size;/);
  });

  it('usa os limites medidos (772 px compacto, 950 px completo)', () => {
    expect(css).toContain('@container (min-width: 772px)');
    expect(css).toContain('@container (min-width: 950px)');
  });

  it('não mistura visibilidade de viewport com container query', () => {
    expect(fonte).not.toMatch(/className="hidden items-center gap-[^"]*lg:flex/);
    expect(fonte).not.toContain('lg:hidden');
    expect(fonte).not.toContain('@container-[min-width:');
  });

  it('usa um único rótulo canônico nos dois tipos de item', () => {
    const rotulos = fonte.match(/<span className="jse-nav-label">\{item\.label\}<\/span>/g) ?? [];
    expect(rotulos).toHaveLength(2);
    expect(fonte).not.toMatch(/hidden min-\[1536px\]:inline">\{item\.label\}/);
  });

  it('mantém os 7 destinos com nome acessível no modo somente ícones', () => {
    const itens = fonte.match(/aria-label=\{item\.label\}/g) ?? [];
    const titulos = fonte.match(/title=\{item\.label\}/g) ?? [];
    expect(itens).toHaveLength(2);
    expect(titulos).toHaveLength(2);
    expect(fonte).toContain('aria-label={`Abrir opções de ${item.label}`}');
  });

  it('não remove nenhuma ação: cadastro, acesso, tema e hamburger', () => {
    expect(fonte).toContain('aria-label="Cadastrar Currículo"');
    expect(fonte).toContain('title="Cadastrar Currículo"');
    expect(fonte).toContain('aria-label="Alternar tema"');
    expect(fonte).toContain('aria-label="Meu Painel"');
    expect(fonte).toContain('aria-label="Entrar"');
    expect(fonte).toContain('aria-label="Abrir menu"');
    expect(fonte).toContain('jse-nav-burger');
  });

  it('expõe os rótulos dos CTAs apenas no modo completo', () => {
    expect(fonte).toContain('<span className="jse-nav-cta-label">Cadastrar Currículo</span>');
    expect(fonte).toContain('<span className="jse-nav-cta-label">Entrar</span>');
    expect(fonte).toContain('<span className="jse-nav-cta-label">Meu Painel</span>');
    expect(css).toMatch(/min-width: 950px\)[\s\S]*?\.jse-nav-cta-label\s*\{\s*display: inline;/);
  });

  it('renderiza uma única navbar (uma fonte canônica de itens)', () => {
    const navs = fonte.match(/aria-label="Navegação principal"/g) ?? [];
    expect(navs).toHaveLength(1);
  });

  it('não usa overflow como disfarce nem quebra a barra em duas linhas', () => {
    expect(css).not.toMatch(/overflow-x?\s*:\s*hidden/);
    expect(css).not.toContain('flex-wrap');
    expect(fonte).not.toMatch(/jse-navbar-row[^"]*flex-wrap/);
  });

  it('fecha o drawer quando a janela passa para o modo compacto', () => {
    expect(fonte).toContain("window.matchMedia('(min-width: 820px)')");
    expect(css).toMatch(/@media \(min-width: 820px\)/);
  });
});
