import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const DIST_INDEX = resolve(ROOT, 'dist/index.html');
const PRERENDER_SCRIPT = resolve(ROOT, 'scripts/prerender-public-seo.mjs');

/**
 * P0 anti-FOUC — regressão do artefato publicado.
 *
 * O visitante via a lista de links do SEO antes do cinema porque o HTML
 * publicado era de uma versão anterior do prerender (sem bootstrap no <head>).
 * Estes testes falham se o bootstrap/CSS crítico sair do gerador ou do HTML
 * gerado, que é exatamente o caminho que chega à Hostinger.
 */
describe('P0 anti-FOUC — prerender', () => {
  it('gerador injeta bootstrap síncrono e CSS crítico', () => {
    expect(existsSync(PRERENDER_SCRIPT)).toBe(true);
    const source = readFileSync(PRERENDER_SCRIPT, 'utf8');
    expect(source).toMatch(/data-prerender-bootstrap="1"/);
    expect(source).toMatch(/html\.classList\.add\("js-init"\)/);
    expect(source).toMatch(/js-init\s+#seo-prerendered/);
    expect(source).toMatch(/__seoReleaseFallback/);
    expect(source).toMatch(/__seoRestoreFallback/);
    // O gerador não pode destruir o fallback com innerHTML = '' (a recuperação
    // de falha precisa do conteúdo em #root).
    expect(source).not.toMatch(/innerHTML\s*=\s*['"]{2}/);
    // A ocultação é exclusiva do fallback pré-renderizado, não da página.
    expect(source).not.toMatch(/js-init\s+body\s*\{[^}]*display:\s*none/);
  });

  it('HTML gerado da Home esconde o fallback antes do primeiro paint', () => {
    if (!existsSync(DIST_INDEX)) {
      // Sem build local não há artefato para inspecionar; o gate do CI cobre
      // este caso executando o build antes dos testes.
      console.warn(
        '[anti-fouc] dist/index.html ausente: rode `npm run build`.',
      );
      return;
    }
    const html = readFileSync(DIST_INDEX, 'utf8');
    expect(html).toMatch(/data-prerender-bootstrap="1"/);
    expect(html).toMatch(/data-prerender-critical="1"/);
    expect(html).toMatch(/js-init\s+#seo-prerendered/);
    expect(html).toMatch(/<div id="root" class="no-js">/);
    expect(html).toMatch(/id="seo-prerendered"/);
  });

  it('main.tsx usa ReactCommitSignal com useLayoutEffect para sinalizar montagem', () => {
    const main = readFileSync(resolve(ROOT, 'src/main.tsx'), 'utf8');
    const renderIndex = main.indexOf('createRoot(container).render(');
    const layoutEffectIndex = main.indexOf('useLayoutEffect(() =>');
    const mountedIndex = main.indexOf('window.__reactMounted = true;');
    const releaseIndex = main.indexOf('__seoReleaseFallback?.();');
    const restoreIndex = main.indexOf('__seoRestoreFallback?.();');
    const catchIndex = main.indexOf('} catch (error) {');
    const commitSignalIndex = main.indexOf('function ReactCommitSignal()');
    const commitSignalUsageIndex = main.indexOf('<ReactCommitSignal />');
    expect(renderIndex).toBeGreaterThan(-1);
    expect(layoutEffectIndex).toBeGreaterThan(-1);
    expect(mountedIndex).toBeGreaterThan(layoutEffectIndex);
    expect(releaseIndex).toBeGreaterThan(mountedIndex);
    expect(commitSignalIndex).toBeGreaterThan(-1);
    expect(commitSignalUsageIndex).toBeGreaterThan(renderIndex);
    expect(catchIndex).toBeGreaterThan(-1);
    expect(restoreIndex).toBeGreaterThan(catchIndex);
    expect(main).toMatch(/__seoReleaseFallback\?\.\(\)/);
    expect(main).toMatch(/__seoRestoreFallback\?\.\(\)/);
    // Não limpar #root antes do React montar.
    expect(main).not.toMatch(/innerHTML\s*=\s*['"]{2}/);
  });
});
