import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/styles/navbar-modes.css'), 'utf8');
const component = readFileSync(resolve(process.cwd(), 'src/components/layout/Navbar.tsx'), 'utf8');

describe('contrato responsivo da navbar publica', () => {
  it('nao oferece modo intermediario somente com icones', () => {
    expect(css).not.toMatch(/@container\s*\(min-width:\s*720px\)/);
    expect(css).not.toContain('compacto (s');
  });

  it('ativa menu desktop e rotulos no mesmo breakpoint', () => {
    const desktop = css.match(/@container\s*\(min-width:\s*1230px\)\s*\{([\s\S]*?)\n\}/)?.[1];

    expect(desktop).toContain('.jse-nav-primary');
    expect(desktop).toContain('display: flex');
    expect(desktop).toContain('.jse-nav-label');
    expect(desktop).toContain('display: inline');
    expect(desktop).toContain('.jse-nav-cta-label');
  });

  it('fecha o drawer somente quando o modo desktop completo passa a existir', () => {
    expect(css).toMatch(/@media\s*\(min-width:\s*1280px\)/);
    expect(component).toContain("window.matchMedia('(min-width: 1280px)')");
    expect(component).not.toContain("window.matchMedia('(min-width: 768px)')");
  });

  it('mantem topo, dropdowns e drawer em superficies opacas', () => {
    expect(component).toContain('bg-background');
    expect(component).toContain('shadow-lg');
    expect(component).not.toContain("'bg-transparent'");
    expect(component).not.toContain('bg-background/95');
    expect(component).toContain('jse-nav-drawer overlay-panel bg-background');
  });

  it('aplica transparencia leve somente ao desktop depois do scroll', () => {
    expect(component).toContain("scrolled && 'jse-public-navbar--scrolled shadow-xl'");
    expect(css).toMatch(/@media\s*\(min-width:\s*1280px\)[\s\S]*\.jse-public-navbar--scrolled/);
    expect(css).toContain('hsl(var(--background) / 0.94)');
  });

  it('nao reintroduz gap largo que estoura a faixa em 1280px', () => {
    expect(component).not.toContain('sm:gap-4');
    expect(component).toContain('jse-navbar-row flex items-center justify-between gap-2');
  });
});
