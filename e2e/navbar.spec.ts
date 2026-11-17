import { test, expect } from '@playwright/test';

/**
 * Homologação real da navbar pública.
 *
 * Requisito do proprietário: em 1366 px os sete grupos (Início, Vagas, Serviços,
 * Empresas, Cursos, Conteúdos, Contato) precisam estar VISÍVEIS como texto — não
 * apenas presentes no DOM, em `aria-label` ou `title`.
 *
 * Executar com o dev server no ar:
 *   E2E_BASE_URL=http://localhost:3000 npx playwright test e2e/navbar.spec.ts
 */
const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3004';
const GRUPOS = [
  'Início',
  'Vagas',
  'Serviços',
  'Empresas',
  'Cursos',
  'Conteúdos',
  'Contato',
];
const LARGURAS_DESKTOP = [1024, 1280, 1366, 1440, 1920];

async function abrirSemCinema(
  page: import('@playwright/test').Page,
  rota = '/',
) {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${BASE_URL}${rota}`, { waitUntil: 'networkidle' });
  const pular = page.getByRole('button', { name: 'Pular' });
  if ((await pular.count()) > 0) {
    await pular.click().catch(() => {});
    await page.waitForLoadState('networkidle');
  }
}

test.describe('Navbar pública — nomes visíveis no desktop', () => {
  for (const largura of LARGURAS_DESKTOP) {
    test(`mostra os sete nomes em ${largura}px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 800 });
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      const pular = page.getByRole('button', { name: 'Pular' });
      if ((await pular.count()) > 0) {
        await pular.click().catch(() => {});
        await page.waitForLoadState('networkidle');
      }

      const nav = page.getByRole('navigation', { name: 'Navegação principal' });
      await expect(nav).toBeVisible();
      for (const grupo of GRUPOS) {
        await expect(
          nav.getByRole('link', { name: grupo, exact: true }).first(),
        ).toBeVisible();
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  test('exibe o rótulo "Cadastrar Currículo" em 1366px', async ({ page }) => {
    await abrirSemCinema(page);
    const cta = page
      .getByRole('link', { name: 'Cadastrar Currículo', exact: true })
      .first();
    await expect(cta).toBeVisible();
    await expect(
      cta.locator('span', { hasText: 'Cadastrar Currículo' }),
    ).toBeVisible();
  });

  test('mantém drawer e menu inferior no mobile, sem overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    const pular = page.getByRole('button', { name: 'Pular' });
    if ((await pular.count()) > 0) {
      await pular.click().catch(() => {});
      await page.waitForLoadState('networkidle');
    }
    await expect(
      page.getByRole('button', { name: 'Abrir menu', exact: true }),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
