import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { shouldShowCinema } from '@/components/sections/cinema-gate';

/**
 * Regressão do P0 "loading cobrindo a entrada cinematográfica".
 *
 * EVIDÊNCIA (Playwright, dist de produção, contexto sem sessionStorage):
 *  - antes: em t≈320-337 ms o elemento visível era o RouteLoadingFallback da
 *    rota lazy (`div.space-y-3`, com `[role=status]`); o cinema só entrava em
 *    t≈466-486 ms, e seu primeiro pixel era um anel pulsante (`bg-muted
 *    animate-pulse`) enquanto a imagem institucional decodificava.
 *  - depois: em t≈356-379 ms o cinema já estava no topo (z=100) sobre fundo
 *    preto, sem spinner concorrente.
 *
 * As asserções abaixo travam as duas causas estruturais: (1) a decisão de
 * montar o cinema adiada para um `useEffect` e (2) o fallback de rota lazy
 * incondicional.
 */

const APP = readFileSync(resolve(import.meta.dirname, '../../App.tsx'), 'utf8');
const CINEMA = readFileSync(
  resolve(
    import.meta.dirname,
    '../../components/sections/CinematicShowcase.tsx',
  ),
  'utf8',
);

describe('P0 cinema — primeira pintura', () => {
  it('não adia a decisão de montar o cinema para depois da montagem', () => {
    // O padrão que causou a regressão: `useState(false)` + `setInteractive(true)`
    // dentro de um `useEffect`. Com isso, o React pintava as rotas (e o loading
    // do Suspense) antes de sobrepor o cinema.
    expect(APP).not.toMatch(
      /useState\(\s*false\s*\)[\s\S]{0,200}setInteractive\(\s*true\s*\)/,
    );
    expect(APP).toMatch(/const \[interactive\] = useState\(true\)/);
  });

  it('desliga o fallback de rota lazy enquanto o cinema está no ar', () => {
    expect(APP.replace(/\s+/g, '')).toContain(
      '<Suspensefallback={suppressRouteLoading?null:<RouteLoadingFallback/>}>',
    );
  });

  it('passa a supressão para a árvore de rotas', () => {
    expect(APP).toMatch(
      /<RoutesAndLayout suppressRouteLoading=\{suppressUnderlying\} \/>/,
    );
  });

  it('mantém a página de destino montada (sem redirecionar para a Home)', () => {
    // O cinema é um overlay: a URL de entrada continua sendo a página renderizada.
    expect(APP).not.toMatch(/navigate\(\s*['"]\/['"]\s*\)/);
  });

  it('não usa mais spinner pulsante como primeiro pixel do cinema', () => {
    // A asserção mira o JSX: comentários citam o defeito antigo de propósito.
    expect(CINEMA).not.toMatch(/<div[^>]*animate-pulse/);
    expect(CINEMA).not.toMatch(/<div[^>]*bg-surface-alt/);
    expect(CINEMA).toMatch(
      /<div className="absolute inset-0 bg-black" aria-hidden="true" \/>/,
    );
  });

  it('preserva o fundo, os tempos e o botão Pular do cinema aprovado', () => {
    expect(CINEMA).toMatch(/fixed inset-0 z-\[100\]/);
    expect(CINEMA).toMatch(/CINEMATIC_TIMING\.ENTER_MS/);
    expect(CINEMA).toMatch(/CINEMATIC_TIMING\.HOLD_MS/);
    expect(CINEMA).toMatch(/CINEMATIC_TIMING\.EXIT_MS/);
    expect(CINEMA).toMatch(/Pular/);
  });
});

describe('P0 cinema — gate de entrada', () => {
  it('classe deep links públicos como entrada de cinema', () => {
    for (const path of [
      '/',
      '/vagas',
      '/vagas/consultor-de-vendas-hibrido',
      '/servicos/processo-de-rh',
      '/blog/como-conseguir-emprego',
    ]) {
      expect(shouldShowCinema({ pathname: path, introComplete: false })).toBe(
        true,
      );
    }
  });

  it('não repete o cinema depois de concluído na sessão', () => {
    expect(shouldShowCinema({ pathname: '/', introComplete: true })).toBe(
      false,
    );
  });
});
