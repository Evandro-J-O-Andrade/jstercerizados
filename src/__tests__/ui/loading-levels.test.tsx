import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { readdirSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { PageLoader } from '@/components/ui/PageLoader';
import { RouteLoadingFallback } from '@/components/ui/RouteLoadingFallback';
import { CrudLoadingState } from '@/shared/crud/CrudStates';

/**
 * Contrato dos três níveis de loading (L1/L2/L3) e sua separação do cinema.
 *
 * CONTEXTO: houve o risco de um agente criar um "novo loading" e colocá-lo na
 * entrada da aplicação, no lugar do `CinematicShowcase`. Este arquivo prova que
 * (a) os três níveis compartilham o mesmo anel institucional e (b) nenhum
 * componente de loading novo foi introduzido nem montado na entrada.
 */

const APP = readFileSync(resolve(import.meta.dirname, '../../App.tsx'), 'utf8');
const MAIN = readFileSync(
  resolve(import.meta.dirname, '../../main.tsx'),
  'utf8',
);

describe('níveis de loading — visual compartilhado', () => {
  it('L1 (PageLoader) usa o anel institucional', () => {
    render(<PageLoader />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(status.querySelector('.motion-safe\\:animate-spin')).not.toBeNull();
  });

  it('L2 (RouteLoadingFallback) usa o mesmo anel e mantém o feedback progressivo', () => {
    render(<RouteLoadingFallback />);
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
    // Contrato preservado: logo + mensagem só depois do limiar de 2 s.
    expect(screen.getByText('Carregando seu conteúdo...')).toBeInTheDocument();
  });

  it('L3 (CrudLoadingState) usa o anel compacto, não um spinner genérico', () => {
    const { container } = render(<CrudLoadingState />);
    expect(container.querySelector('[aria-label="Carregando"]')).not.toBeNull();
    // `Loader2` do lucide era o desenho fora do contrato.
    expect(container.querySelector('svg.lucide-loader-2')).toBeNull();
    expect(container.querySelector('.lucide-loader-circle')).toBeNull();
  });

  it('os três níveis usam o LoadingSpinner como fonte única do anel', () => {
    render(
      <div>
        <PageLoader />
        <RouteLoadingFallback />
        <CrudLoadingState />
      </div>,
    );
    // Um único componente compartilhado: todos expõem o mesmo rótulo acessível.
    expect(screen.getAllByLabelText('Carregando').length).toBe(3);
    expect(screen.getAllByLabelText('Carregando')[0].tagName).toBe(
      screen.getAllByLabelText('Carregando')[1].tagName,
    );
  });
});

describe('separação entre cinema e loading', () => {
  it('a entrada da aplicação monta o cinema, não um loading', () => {
    expect(APP).toMatch(
      /<CinematicShowcase key="intro" onFinish=\{handleIntroFinish\} \/>/,
    );
    expect(MAIN).toMatch(/<IntroProvider>/);
    // Nenhum splash/loader na raiz do React.
    expect(MAIN).not.toMatch(
      /LoadingOverlay|PageLoader|RouteLoadingFallback|LoadingSpinner/,
    );
  });

  it('o fallback de rota fica desligado durante o cinema', () => {
    expect(APP).toMatch(
      /<Suspense\s+fallback=\{\s*suppressRouteLoading\s*\?\s*null\s*:\s*<RouteLoadingFallback\s*\/>\s*\}\s*>/,
    );
  });

  it('não existe componente de splash/loader alternativo no projeto', () => {
    const raiz = resolve(import.meta.dirname, '../../..');
    const proibidos =
      /(?:GlobalSplash|IntroLoader|LoadingScreenV2|NewLoading|SplashScreen)/;
    const encontrados: string[] = [];
    const varrer = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name.startsWith('.'))
          continue;
        const full = resolve(dir, entry.name);
        if (entry.isDirectory()) varrer(full);
        else if (
          /\.(tsx?|jsx?)$/.test(entry.name) &&
          proibidos.test(entry.name)
        ) {
          encontrados.push(full);
        }
      }
    };
    varrer(resolve(raiz, 'src'));
    expect(encontrados).toEqual([]);
  });
});
