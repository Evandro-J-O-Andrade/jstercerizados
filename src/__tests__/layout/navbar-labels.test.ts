import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const NAVBAR = resolve(process.cwd(), 'src/components/layout/Navbar.tsx');
const MODES = resolve(process.cwd(), 'src/styles/navbar-modes.css');
const source = readFileSync(NAVBAR, 'utf8');
const css = readFileSync(MODES, 'utf8');

describe('public navbar responsive source contract', () => {
  it('uses the measured 1440px viewport breakpoint, not container queries', () => {
    expect(source).toContain("window.matchMedia('(min-width: 1440px)')");
    expect(css).toMatch(/@media\s*\(min-width:\s*1440px\)/);
    expect(css).not.toContain('@container');
    expect(css).not.toContain('container-type:');
  });

  it('shows the full navigation and CTA labels together at the desktop breakpoint', () => {
    const desktop = css.match(
      /@media\s*\(min-width:\s*1440px\)\s*\{([\s\S]*?)\n\}/,
    )?.[1];

    expect(desktop).toContain('.jse-nav-primary');
    expect(desktop).toContain('display: flex');
    expect(desktop).toContain('.jse-nav-label');
    expect(desktop).toContain('display: inline');
    expect(desktop).toContain('.jse-nav-cta');
    expect(desktop).toContain('.jse-nav-cta-label');
  });

  it('keeps hamburger navigation available below the full desktop breakpoint', () => {
    expect(css).toMatch(
      /\.jse-navbar-row \.jse-nav-primary\s*\{\s*display:\s*none;/,
    );
    expect(css).toMatch(
      /\.jse-navbar-row \.jse-nav-burger\s*\{\s*display:\s*inline-flex;/,
    );
    expect(source).toContain('aria-label="Abrir menu"');
  });

  it('uses one canonical label class for both primary-nav item shapes', () => {
    const labels =
      source.match(
        /<span className="jse-nav-label">\{item\.label\}<\/span>/g,
      ) ?? [];
    expect(labels).toHaveLength(2);
  });

  it('keeps destinations and actions accessible when visual labels are hidden', () => {
    expect(source.match(/aria-label=\{item\.label\}/g)).toHaveLength(2);
    expect(source.match(/title=\{item\.label\}/g)).toHaveLength(2);
    expect(source).toContain('aria-label={`Abrir opções de ${item.label}`}');
    expect(source).toContain('aria-label="Alternar tema"');
    expect(source).toContain('aria-label="Meu Painel"');
    expect(source).toContain('aria-label="Entrar"');
    expect(source).toContain('jse-nav-burger');
  });

  it('exposes CTA labels in the same desktop media rule', () => {
    expect(source).toContain(
      '<span className="jse-nav-cta-label">Cadastrar Currículo</span>',
    );
    expect(source).toContain(
      '<span className="jse-nav-cta-label">Entrar</span>',
    );
    expect(source).toContain(
      '<span className="jse-nav-cta-label">Meu Painel</span>',
    );
    expect(css).toMatch(
      /min-width:\s*1440px[\s\S]*?\.jse-nav-cta-label\s*\{\s*display:\s*inline;/,
    );
  });

  it('renders one canonical primary navigation and avoids overflow-based wrapping', () => {
    expect(source.match(/aria-label="Navegação principal"/g)).toHaveLength(1);
    expect(css).not.toMatch(/overflow-x?\s*:\s*hidden/);
    expect(css).not.toContain('flex-wrap');
    expect(source).not.toMatch(/jse-navbar-row[^"]*flex-wrap/);
  });
});
