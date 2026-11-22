import { test, expect, type Page } from '@playwright/test';

/**
 * Homologação E2E da navegação editorial (/blog) - P0.
 * Executar com dev server no ar (usar servidor já estável, preferencialmente porta 3000):
 *   $env:E2E_BASE_URL='http://localhost:3000'; npx playwright test e2e/editorial-navigation.spec.ts --project=chromium
 *
 * Cenários sensíveis (cards de link e filtros) são independentes para evitar timeouts em
 * cadeia e facilitar evidência/trace por destino.
 */
const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000';

async function abrirSemCinema(page: Page, rota = '/blog') {
  const url = `${BASE_URL}${rota}`;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  } catch {
    // Retry único para tolerar instabilidade transitória do dev server (HMR/sobrecarga),
    // sem mascarar falhas persistentes de rota/conteúdo.
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  }
  const pular = page.getByRole('button', { name: /pular/i });
  await pular
    .waitFor({ state: 'visible', timeout: 2500 })
    .then(async () => {
      await pular.click();
    })
    .catch(() => {
      // sem cinema/intro
    });
}

async function aguardarPortalBlog(page: Page) {
  await expect(page).toHaveURL(/\/blog(?:\?|$)/, { timeout: 15000 });
  await expect(page.locator('[data-testid="editorial-hero"]')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('[data-testid="editorial-topics"]')).toBeVisible({ timeout: 15000 });
}

async function getTopicsGrid(page: Page) {
  const grid = page.locator('[data-testid="editorial-topics"]');
  await expect(grid).toBeVisible({ timeout: 15000 });
  return grid;
}

async function esperarHeading(page: Page, heading: RegExp) {
  await expect(
    page
      .getByRole('heading')
      .filter({ hasText: heading })
      .first(),
  ).toBeVisible({ timeout: 15000 });
}

type LinkCase = {
  id: string;
  name: RegExp;
  url: RegExp;
  heading: RegExp;
};

const LINK_CASES: LinkCase[] = [
  {
    id: 'curriculo',
    name: /Currículo Profissional/i,
    url: /\/blog\/como-fazer-um-curriculo-que-se-destaque(?:\/|$)/,
    heading: /currículo/i,
  },
  {
    id: 'entrevista',
    name: /Entrevista de Emprego/i,
    url: /\/blog\/como-se-preparar-para-entrevista(?:\/|$)/,
    heading: /entrevista/i,
  },
  {
    id: 'processo-seletivo',
    name: /Processo Seletivo/i,
    url: /\/blog\/recrutamento-e-selecao-como-funciona(?:\/|$)/,
    heading: /recrutamento|seleção/i,
  },
  {
    id: 'tendencias',
    name: /Tendências do Mercado/i,
    url: /\/blog\/tendencias-de-rh-2026(?:\/|$)/,
    heading: /tend/i,
  },
  {
    id: 'cursos',
    name: /Cursos e Qualificação/i,
    url: /\/cursos(?:\/|$)/,
    heading: /cursos|capacita/i,
  },
  {
    id: 'vagas',
    name: /Vagas e Oportunidades/i,
    url: /\/vagas(?:\/|$)/,
    heading: /vagas|oportun/i,
  },
  {
    id: 'facilities',
    name: /Facilities e Terceirização/i,
    url: /\/servicos\/facilities(?:\/|$)/,
    heading: /facilities|servi/i,
  },
];

type FilterCase = {
  id: string;
  name: RegExp;
  expectEmpty: boolean;
  text?: RegExp;
};

const FILTER_CASES: FilterCase[] = [
  { id: 'primeiro-emprego', name: /Primeiro Emprego/i, expectEmpty: true },
  { id: 'linkedin', name: /LinkedIn e Oportunidades/i, expectEmpty: true },
  { id: 'legislacao', name: /Legislação Trabalhista/i, expectEmpty: true },
  {
    id: 'rh',
    name: /RH e Gestão de Pessoas/i,
    expectEmpty: false,
    text: /RH|recrutamento|gestão/i,
  },
  {
    id: 'empresas',
    name: /Empresas e Negócios/i,
    expectEmpty: false,
    text: /Empresas|mão de obra|contratação/i,
  },
];

async function validarCardLink(page: Page, c: LinkCase) {
  await page.setViewportSize({ width: 1366, height: 768 });
  await abrirSemCinema(page, '/blog');
  await aguardarPortalBlog(page);

  const grid = await getTopicsGrid(page);
  const card = grid.getByRole('link', { name: c.name }).first();
  await expect(card).toBeVisible({ timeout: 10000 });

  await Promise.all([page.waitForURL(c.url, { timeout: 20000 }), card.click()]);

  await expect(page).not.toHaveURL(/404|not-found/i);
  await expect(page.locator('body')).not.toContainText(/404|página não encontrada/i);
  await esperarHeading(page, c.heading);

  await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
  await expect(page).toHaveURL(/\/blog(?:\?|$)/, { timeout: 15000 });
  await expect(page.locator('[data-testid="editorial-topics"]')).toBeVisible({ timeout: 15000 });

  await page.goForward({ waitUntil: 'domcontentloaded' }).catch(() => {});
  await expect(page).toHaveURL(c.url, { timeout: 15000 });
  await esperarHeading(page, c.heading);
}

async function validarCardFiltro(page: Page, f: FilterCase) {
  await page.setViewportSize({ width: 1366, height: 768 });
  await abrirSemCinema(page, '/blog');
  await aguardarPortalBlog(page);
  const grid = await getTopicsGrid(page);
  const card = grid.getByRole('button', { name: f.name }).first();
  await expect(card).toBeVisible({ timeout: 10000 });
  await card.click();
  if (f.expectEmpty) {
    await expect(page.getByText(/Não há artigos publicados nesta categoria/i)).toBeVisible({
      timeout: 15000,
    });
  } else {
    await expect(
      page.locator('[aria-label="Últimos artigos"], section:has-text("Últimas do Blog")').first(),
    ).toBeVisible({ timeout: 15000 });
    if (f.text) {
      await expect(page.getByText(f.text).first()).toBeVisible({ timeout: 15000 });
    }
  }
}

test.describe('Blog editorial - P0 navegação', () => {
  test('renderiza hero, jornal e 12 cards temáticos', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await abrirSemCinema(page, '/blog');
    await aguardarPortalBlog(page);
    await expect(page.locator('[data-testid="editorial-journal"]')).toBeVisible();
    const grid = await getTopicsGrid(page);
    await expect(grid.locator('a, button')).toHaveCount(12);
  });

  test.describe('cards com link de artigo/rota navegam para destino correto (independentes)', () => {
    for (const c of LINK_CASES) {
      test(`card link: ${c.id}`, async ({ page }) => {
        await validarCardLink(page, c);
      });
    }
  });

  test.describe('cards com filtro aplicam categoria e mostram estado correto/honesto (independentes)', () => {
    for (const f of FILTER_CASES) {
      test(`card filtro: ${f.id}`, async ({ page }) => {
        await validarCardFiltro(page, f);
      });
    }
  });

  test('filtro via URL direta, reload e navegação de histórico', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await abrirSemCinema(page, '/blog?categoria=RH');
    await expect(page).toHaveURL(/\/blog\?categoria=RH/);
    await expect(
      page.locator('[aria-label="Últimos artigos"], section:has-text("Últimas do Blog")').first(),
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/recrutamento/i).first()).toBeVisible({ timeout: 15000 });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/blog\?categoria=RH/);
    await expect(page.getByText(/recrutamento/i).first()).toBeVisible({ timeout: 15000 });

    await abrirSemCinema(page, '/blog');
    await aguardarPortalBlog(page);
    await page.goBack().catch(() => {});
    await expect(page).toHaveURL(/\/blog(?:\?|$)/, { timeout: 15000 });
  });

  test('portais relacionados carregam conteúdo correspondente', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const routes = [
      { path: '/noticias', heading: /notícias|jornal/i },
      { path: '/cursos', heading: /cursos|capacita/i },
      { path: '/empresas/conteudos', heading: /conteúdos|empresas|soluções/i },
      { path: '/servicos/facilities', heading: /facilities|serviço/i },
    ];
    for (const r of routes) {
      await abrirSemCinema(page, r.path);
      await expect(page).toHaveURL(new RegExp(`${r.path.replace(/\//g, '\\/')}(?:\\/|$|\\?)`));
      await expect(page.locator('body')).not.toContainText(/página não encontrada/i);
      await esperarHeading(page, r.heading);
    }
  });

  test('capturas responsivas light/dark do blog', async ({ page }) => {
    const viewports = [
      { w: 390, h: 844, name: 'mobile' },
      { w: 768, h: 1024, name: 'tablet' },
      { w: 1366, h: 768, name: 'desktop' },
      { w: 1920, h: 1080, name: 'wide' },
    ];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await abrirSemCinema(page, '/blog');
      await aguardarPortalBlog(page);
      await page.screenshot({ path: `test-results/blog-${vp.name}-light.png`, fullPage: true }).catch(() => {});
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.screenshot({ path: `test-results/blog-${vp.name}-dark.png`, fullPage: true }).catch(() => {});
      await page.emulateMedia({ colorScheme: 'light' });
    }
  });
});
