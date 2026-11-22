import { test, expect, type Page } from '@playwright/test';

/**
 * Contrato de altura dos heros públicos.
 *
 * Referência: bloco do hero de `/empresas` (badge → CTAs) medido em
 * 19/11/2026. Os valores abaixo são o piso aprovado; ver
 * `src/styles/public-hero-contract.css`.
 */
const BASE = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3004';

test.use({ reducedMotion: 'reduce' });

const CONTRACT = [
  { width: 390, height: 404, label: 'mobile' },
  { width: 768, height: 312, label: 'tablet' },
  { width: 1366, height: 264, label: 'desktop' },
  { width: 1920, height: 264, label: 'desktop-wide' },
] as const;

const HEROES = [
  {
    route: '/',
    selector: '.jse-public-hero--cinematic',
    allowsDecorativeOverflow: true,
    settleMs: 1200,
  },
  { route: '/empresas/', selector: '.jse-public-hero' },
  { route: '/vagas/', selector: '.jse-vp__hero' },
  {
    route: '/vagas/auxiliar-de-laminacao-poa/',
    selector: '.jse-vp__detail-hero',
  },
  { route: '/blog/', selector: '.jse-ep__banner--hero' },
  { route: '/empresas/conteudos/', selector: '.jse-ep__banner--hero' },
  { route: '/servicos/', selector: '.jse-public-hero-band' },
  { route: '/cursos/', selector: '.jse-public-hero-media' },
  { route: '/noticias/', selector: '.jse-public-hero-media' },
  { route: '/sobre/', selector: '.jse-public-hero-band' },
  { route: '/contato/', selector: '.jse-public-hero-band' },
] as const;

async function measure(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const box = el.getBoundingClientRect();
    const contentBounds = Array.from(
      el.querySelectorAll<HTMLElement>('h1, h2, p, a, button'),
    )
      .filter((node) =>
        node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
      )
      .map((node) => node.getBoundingClientRect());
    return {
      height: Math.round(box.height),
      visibleContentOutside: contentBounds.filter(
        (rect) =>
          rect.width > 0 &&
          rect.height > 0 &&
          (rect.left < box.left - 1 || rect.right > box.right + 1),
      ).length,
      overflowX:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
      clipped:
        el.scrollHeight > Math.ceil(el.clientHeight) + 3 &&
        getComputedStyle(el).overflow !== 'visible',
    };
  }, selector);
}

for (const breakpoint of CONTRACT) {
  test.describe(`hero público @ ${breakpoint.width}px (${breakpoint.label})`, () => {
    test.use({ viewport: { width: breakpoint.width, height: 900 } });

    for (const hero of HEROES) {
      test(`${hero.route} respeita o piso de ${breakpoint.height}px`, async ({
        page,
      }) => {
        await page.goto(`${BASE}${hero.route}`, {
          waitUntil: 'domcontentloaded',
        });
        await page.waitForSelector(hero.selector, { timeout: 20000 });
        await page.evaluate(() => document.fonts.ready);
        if ('settleMs' in hero) await page.waitForTimeout(hero.settleMs);

        const box = await measure(page, hero.selector);
        expect(box, `hero ausente em ${hero.route}`).not.toBeNull();
        expect(
          box!.height,
          `${hero.route} tem hero menor que o padrão de /empresas`,
        ).toBeGreaterThanOrEqual(breakpoint.height);
        expect(box!.overflowX, `${hero.route} tem overflow horizontal`).toBe(0);
        expect(
          box!.visibleContentOutside,
          `${hero.route} tem texto ou acao fora da faixa do hero`,
        ).toBe(0);
        if (!('allowsDecorativeOverflow' in hero)) {
          expect(box!.clipped, `${hero.route} corta o conteúdo do hero`).toBe(
            false,
          );
        }
      });
    }
  });
}

test.describe('reflow equivalente a zoom de 200% em mobile', () => {
  test.use({ viewport: { width: 195, height: 450 } });

  for (const hero of HEROES) {
    test(`${hero.route} mantem texto e acoes dentro da faixa`, async ({
      page,
    }) => {
      await page.goto(`${BASE}${hero.route}`, {
        waitUntil: 'domcontentloaded',
      });
      await page.waitForSelector(hero.selector, { timeout: 20000 });
      await page.evaluate(() => document.fonts.ready);
      if ('settleMs' in hero) await page.waitForTimeout(hero.settleMs);

      const box = await measure(page, hero.selector);
      expect(box, `hero ausente em ${hero.route}`).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(404);
      expect(box!.visibleContentOutside).toBe(0);
      expect(box!.overflowX).toBe(0);
      if (!('allowsDecorativeOverflow' in hero)) {
        expect(box!.clipped).toBe(false);
      }
    });
  }
});

test.describe('endereço público da vaga', () => {
  test('o slug antigo resolve no endereço novo e declara canonical único', async ({
    page,
  }) => {
    await page.goto(`${BASE}/vagas/auxiliar-de-laminacao-poa-2026-11/`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.jse-vp__detail-hero', { timeout: 20000 });

    expect(new URL(page.url()).pathname.replace(/\/$/, '')).toBe(
      '/vagas/auxiliar-de-laminacao-poa',
    );

    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute('href');
    expect(canonical).toBe(
      'https://jsempregos.com.br/vagas/auxiliar-de-laminacao-poa',
    );

    const ogUrl = await page
      .locator('meta[property="og:url"]')
      .getAttribute('content');
    expect(ogUrl).toBe(
      'https://jsempregos.com.br/vagas/auxiliar-de-laminacao-poa',
    );
  });

  test('o endereço novo não depende de redirecionamento no cliente', async ({
    page,
  }) => {
    await page.goto(`${BASE}/vagas/auxiliar-de-laminacao-poa/`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.jse-vp__detail-hero', { timeout: 20000 });

    expect(new URL(page.url()).pathname.replace(/\/$/, '')).toBe(
      '/vagas/auxiliar-de-laminacao-poa',
    );
    await expect(page.locator('h1')).toContainText(/laminação/i);
  });
});
