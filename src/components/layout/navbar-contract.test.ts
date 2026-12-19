import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(
  resolve(process.cwd(), 'src/styles/navbar-modes.css'),
  'utf8',
);
const component = readFileSync(
  resolve(process.cwd(), 'src/components/layout/Navbar.tsx'),
  'utf8',
);

describe('public navbar responsive contract', () => {
  it('does not introduce an intermediate icon-only mode', () => {
    expect(css).not.toContain('@container');
    expect(css).not.toContain('compact-only');
  });

  it('enables desktop destinations and labels together at 1440px', () => {
    const desktop = css.match(
      /@media\s*\(min-width:\s*1440px\)\s*\{([\s\S]*?)\n\}/,
    )?.[1];

    expect(desktop).toContain('.jse-nav-primary');
    expect(desktop).toContain('display: flex');
    expect(desktop).toContain('.jse-nav-label');
    expect(desktop).toContain('display: inline');
    expect(desktop).toContain('.jse-nav-cta-label');
  });

  it('closes the drawer only when the full desktop mode becomes available', () => {
    expect(css).toMatch(/@media\s*\(min-width:\s*1440px\)/);
    expect(component).toContain("window.matchMedia('(min-width: 1440px)')");
    expect(component).not.toContain("window.matchMedia('(min-width: 768px)')");
  });

  it('keeps header and drawer surfaces opaque', () => {
    expect(component).toContain('jse-nav-drawer overlay-panel');
    expect(component).toContain('shadow-xl');
    expect(css).toMatch(
      /\.jse-nav-drawer\s*\{[^}]*background-color:\s*hsl\(var\(--background\)\) !important;/s,
    );
    expect(css).toMatch(/\.jse-nav-drawer\s*\{[^}]*opacity:\s*1 !important;/s);
    expect(css).not.toContain('bg-background/95');
  });

  it('applies the scrolled header surface through its canonical class', () => {
    expect(component).toContain(
      "scrolled && 'jse-navbar-header--scrolled shadow-xl'",
    );
    expect(css).toContain('.jse-navbar-header--scrolled');
    expect(css).toContain('hsl(var(--background) / 0.85)');
  });

  it('keeps the navbar row compact without a wide gap', () => {
    expect(component).not.toContain('sm:gap-4');
    expect(component).toContain(
      'jse-navbar-row flex items-center justify-between gap-2',
    );
  });
});
