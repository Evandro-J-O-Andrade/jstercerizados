import { test, expect, type Locator, type Page } from '@playwright/test';

/**
 * Regressão visual e funcional da navbar pública em dois modos.
 *
 * Contrato vigente (medido em 2026-11-20, não arbitrário):
 *   sem espaço -> até 1366 px: hamburger + drawer completo
 *   desktop    -> 1440 px+: ícones + rótulos + CTAs completos
 *
 * A troca é decidida pela largura ÚTIL da barra (container query), então um
 * desktop de 1440 px recebe ícones + textos — antes ele caía em "somente
 * ícones" e, ao forçar os rótulos em 1536 px, estourava a borda direita.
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
const LARGURAS_MOBILE = [390, 768, 1024, 1280, 1366];
const LARGURAS_COMPLETAS = [1440, 1920];

async function abrirSemCinema(page: Page, largura: number, rota = '/faq') {
  await page.setViewportSize({ width: largura, height: 800 });
  await page.goto(`${BASE_URL}${rota}`, { waitUntil: 'domcontentloaded' });
  const pular = page.getByRole('button', { name: 'Pular' });
  if ((await pular.count()) > 0) {
    await pular.click().catch(() => {});
    await page.waitForTimeout(400);
  }
}

async function esperarNavbar(page: Page) {
  const header = page.locator('header').first();
  await expect(header).toBeVisible();
  return header;
}

async function esperarSemCortes(page: Page) {
  const resultado = await page
    .locator('header')
    .first()
    .evaluate((header) => {
      const linha = header.firstElementChild as HTMLElement | null;
      const visiveis = Array.from(
        header.querySelectorAll<HTMLElement>('a, button, nav'),
      ).filter((elemento) => {
        const estilo = getComputedStyle(elemento);
        const retangulo = elemento.getBoundingClientRect();
        return (
          estilo.display !== 'none' &&
          estilo.visibility !== 'hidden' &&
          retangulo.width > 0 &&
          retangulo.height > 0
        );
      });

      return {
        overflowDocumento:
          document.documentElement.scrollWidth - window.innerWidth,
        overflowLinha: linha ? linha.scrollWidth - linha.clientWidth : 0,
        cortados: visiveis
          .map((elemento) => {
            const retangulo = elemento.getBoundingClientRect();
            return {
              nome:
                elemento.getAttribute('aria-label') ??
                elemento.textContent?.trim(),
              esquerda: retangulo.left,
              direita: retangulo.right,
            };
          })
          .filter(
            ({ esquerda, direita }) =>
              esquerda < -0.5 || direita > window.innerWidth + 0.5,
          ),
      };
    });

  expect(resultado.overflowDocumento).toBeLessThanOrEqual(1);
  expect(resultado.overflowLinha).toBeLessThanOrEqual(1);
  expect(resultado.cortados).toEqual([]);
}

/** A navegação nunca pode invadir a área das ações (tema + CTAs + hamburger). */
async function esperarSemColisao(page: Page) {
  const colide = await page
    .locator('header')
    .first()
    .evaluate((header) => {
      const linha = header.firstElementChild as HTMLElement | null;
      if (!linha) return true;
      const nav = linha.querySelector('nav[aria-label="Navegação principal"]');
      const acoes = linha.lastElementChild as HTMLElement | null;
      if (!nav || !acoes) return false;
      if (getComputedStyle(nav).display === 'none') return false;
      return (
        nav.getBoundingClientRect().right >
        acoes.getBoundingClientRect().left + 1
      );
    });

  expect(colide).toBe(false);
}

async function salvarEvidencia(page: Page, largura: number) {
  const metricas = await page
    .locator('header')
    .first()
    .evaluate((header) => {
      const linha = header.firstElementChild as HTMLElement;
      const nav = header.querySelector<HTMLElement>(
        'nav[aria-label="Navegação principal"]',
      );
      const burger = header.querySelector<HTMLElement>('.jse-nav-burger');
      const rotulos = Array.from(
        header.querySelectorAll<HTMLElement>('.jse-nav-label'),
      );
      return {
        viewport: window.innerWidth,
        larguraUtil: linha.clientWidth,
        overflowDocumento:
          document.documentElement.scrollWidth - window.innerWidth,
        overflowLinha: linha.scrollWidth - linha.clientWidth,
        navVisivel: nav ? getComputedStyle(nav).display !== 'none' : false,
        burgerVisivel: burger
          ? getComputedStyle(burger).display !== 'none'
          : false,
        rotulosVisiveis: rotulos.filter(
          (item) => getComputedStyle(item).display !== 'none',
        ).length,
      };
    });

  console.log(`NAVBAR_METRICS ${JSON.stringify(metricas)}`);
  await page.screenshot({
    path: `artifacts/navbar/navbar-${largura}.png`,
    fullPage: false,
  });
}

async function esperarSuperficieOpaca(locator: Locator) {
  const superficie = await locator.evaluate((elemento) => {
    const cor = getComputedStyle(elemento).backgroundColor;
    const alpha = cor.match(
      /^rgba?\([^,]+,[^,]+,[^,]+(?:,\s*([\d.]+))?\)$/,
    )?.[1];
    return { cor, alpha: alpha == null ? 1 : Number(alpha) };
  });

  expect(superficie.cor).not.toBe('transparent');
  expect(superficie.alpha).toBe(1);
}

async function alphaDaSuperficie(locator: Locator) {
  return locator.evaluate((elemento) => {
    const cor = getComputedStyle(elemento).backgroundColor;
    const alpha = cor.match(
      /^rgba?\([^,]+,[^,]+,[^,]+(?:,\s*([\d.]+))?\)$/,
    )?.[1];
    return alpha == null ? 1 : Number(alpha);
  });
}

test.describe('Navbar pública — responsividade progressiva', () => {
  for (const largura of LARGURAS_MOBILE) {
    test(`usa drawer mobile sem cortes em ${largura}px`, async ({ page }) => {
      await abrirSemCinema(page, largura);
      const header = await esperarNavbar(page);

      await expect(
        header.getByRole('button', { name: 'Abrir menu', exact: true }),
      ).toBeVisible();
      await expect(
        header.getByRole('navigation', { name: 'Navegação principal' }),
      ).toBeHidden();
      await esperarSemCortes(page);
      await salvarEvidencia(page, largura);
    });
  }

  for (const largura of LARGURAS_COMPLETAS) {
    test(`usa ícones e textos sem cortes em ${largura}px`, async ({ page }) => {
      await abrirSemCinema(page, largura);
      const header = await esperarNavbar(page);
      const nav = header.getByRole('navigation', {
        name: 'Navegação principal',
      });

      await expect(nav).toBeVisible();
      for (const grupo of GRUPOS) {
        const link = nav
          .getByRole('link', { name: grupo, exact: true })
          .first();
        await expect(link.locator('svg')).toBeVisible();
        await expect(link.locator('span.jse-nav-label')).toBeVisible();
      }

      await expect(
        header
          .getByRole('link', { name: 'Cadastrar Currículo', exact: true })
          .first()
          .locator('.jse-nav-cta-label'),
      ).toBeVisible();
      await expect(
        header
          .getByRole('link', { name: 'Entrar', exact: true })
          .locator('.jse-nav-cta-label'),
      ).toBeVisible();
      await esperarSemCortes(page);
      await esperarSemColisao(page);
      await salvarEvidencia(page, largura);
    });
  }

  test('mantém a marca proporcional e a navegação compacta no desktop', async ({
    page,
  }) => {
    await abrirSemCinema(page, 1440);
    const header = await esperarNavbar(page);

    const medidas = await header.evaluate((element) => {
      const marca = element.querySelector<HTMLElement>('.jse-navbar-brand');
      const logo = element.querySelector<HTMLImageElement>(
        '.jse-navbar-brand img',
      );
      const nome = element.querySelector<HTMLElement>('.jse-navbar-brand span');
      const nav = element.querySelector<HTMLElement>('.jse-nav-primary');
      if (!marca || !logo || !nome || !nav)
        throw new Error('estrutura da navbar ausente');

      const logoRect = logo.getBoundingClientRect();
      const nomeStyle = getComputedStyle(nome);
      const navStyle = getComputedStyle(nav);
      return {
        logoHeight: logoRect.height,
        nomeFontSize: Number.parseFloat(nomeStyle.fontSize),
        nomeWhiteSpace: nomeStyle.whiteSpace,
        marcaFlexShrink: getComputedStyle(marca).flexShrink,
        navGap: Number.parseFloat(navStyle.columnGap),
      };
    });

    expect(medidas.logoHeight).toBeGreaterThanOrEqual(56);
    expect(medidas.logoHeight).toBeLessThanOrEqual(64);
    expect(medidas.nomeFontSize).toBeGreaterThanOrEqual(23);
    expect(medidas.nomeFontSize).toBeLessThanOrEqual(25);
    expect(medidas.nomeWhiteSpace).toBe('nowrap');
    expect(medidas.marcaFlexShrink).toBe('0');
    expect(medidas.navGap).toBeGreaterThanOrEqual(10);
    expect(medidas.navGap).toBeLessThanOrEqual(12);
  });

  test('destaca a identidade no mobile sem colidir com os controles', async ({
    page,
  }) => {
    for (const largura of [320, 360, 375, 390, 440]) {
      await abrirSemCinema(page, largura);

      const medidas = await page.locator('header').evaluate((header) => {
        const marca = header.querySelector<HTMLElement>('.jse-navbar-brand');
        const logo = header.querySelector<HTMLImageElement>(
          '.jse-navbar-brand img',
        );
        const nome = header.querySelector<HTMLElement>(
          '.jse-navbar-brand span',
        );
        const controles = header.querySelector<HTMLElement>('.jse-nav-ctas');
        const menu = header.querySelector<HTMLElement>(
          'button[aria-label="Abrir menu"]',
        );
        if (!marca || !logo || !nome || !controles || !menu) {
          throw new Error('estrutura mobile da navbar ausente');
        }

        const marcaRect = marca.getBoundingClientRect();
        const logoRect = logo.getBoundingClientRect();
        const controlesRect = controles.getBoundingClientRect();
        return {
          logoHeight: logoRect.height,
          nomeFontSize: Number.parseFloat(getComputedStyle(nome).fontSize),
          marcaRight: marcaRect.right,
          controlesLeft: controlesRect.left,
          viewportWidth: window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          menuVisible: getComputedStyle(menu).display !== 'none',
        };
      });

      const mobileLargo = largura >= 390;
      expect(medidas.logoHeight).toBeGreaterThanOrEqual(mobileLargo ? 54 : 50);
      expect(medidas.logoHeight).toBeLessThanOrEqual(mobileLargo ? 58 : 54);
      expect(medidas.nomeFontSize).toBeGreaterThanOrEqual(
        mobileLargo ? 21 : 19,
      );
      expect(medidas.nomeFontSize).toBeLessThanOrEqual(mobileLargo ? 23 : 21);
      expect(medidas.marcaRight + 8).toBeLessThanOrEqual(
        medidas.controlesLeft + 1,
      );
      expect(medidas.scrollWidth).toBeLessThanOrEqual(medidas.viewportWidth);
      expect(medidas.menuVisible).toBe(true);
    }
  });

  test('dropdown abre dentro da viewport e fecha com Escape', async ({
    page,
  }) => {
    await abrirSemCinema(page, 1440);
    const header = await esperarNavbar(page);
    const nav = header.getByRole('navigation', { name: 'Navegação principal' });

    await nav.getByRole('button', { name: 'Abrir opções de Empresas' }).click();
    const painel = nav.locator('div.absolute').first();
    await expect(painel).toBeVisible();

    const caixa = await painel.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { esquerda: r.left, direita: r.right, topo: r.top };
    });
    expect(caixa.esquerda).toBeGreaterThanOrEqual(-0.5);
    expect(caixa.direita).toBeLessThanOrEqual(
      (await page.evaluate(() => window.innerWidth)) + 0.5,
    );
    expect(caixa.topo).toBeGreaterThan(0);

    await page.keyboard.press('Escape');
    await expect(painel).toBeHidden();
  });

  test('preserva links e sublinks no drawer', async ({ page }) => {
    await abrirSemCinema(page, 390);
    await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();

    const drawer = page.getByRole('navigation', { name: 'Navegação completa' });
    await expect(drawer).toBeVisible();
    await esperarSuperficieOpaca(page.locator('.jse-nav-drawer'));
    await page.screenshot({
      path: 'artifacts/navbar/navbar-390-drawer-open.png',
    });
    for (const grupo of GRUPOS) {
      await expect(
        drawer.getByRole('link', { name: grupo, exact: true }).first(),
      ).toBeVisible();
    }
    await drawer.getByRole('button', { name: /Empresas/i }).click();
    await expect(
      drawer.getByRole('link', { name: 'Divulgar Vaga' }),
    ).toBeVisible();
  });

  test('fecha o drawer com Escape e devolve o foco ao hamburger', async ({
    page,
  }) => {
    await abrirSemCinema(page, 390);
    const hamburger = page.getByRole('button', {
      name: 'Abrir menu',
      exact: true,
    });
    await hamburger.click();
    await expect(
      page.getByRole('navigation', { name: 'Navegação completa' }),
    ).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('navigation', { name: 'Navegação completa' }),
    ).toBeHidden();
    await expect(hamburger).toBeFocused();
  });

  test('preserva rótulos e geometria ao alternar o tema', async ({ page }) => {
    await abrirSemCinema(page, 1440);
    const html = page.locator('html');
    const classeInicial = await html.getAttribute('class');

    await page.getByRole('button', { name: 'Alternar tema' }).click();
    await expect.poll(() => html.getAttribute('class')).not.toBe(classeInicial);

    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    for (const grupo of GRUPOS) {
      await expect(
        nav
          .getByRole('link', { name: grupo, exact: true })
          .first()
          .locator('.jse-nav-label'),
      ).toBeVisible();
    }
    await esperarSemCortes(page);
    await esperarSemColisao(page);
  });

  test('mantém header opaco nos dois temas', async ({ page }) => {
    await abrirSemCinema(page, 1440, '/vagas');
    const header = page.locator('header').first();

    await esperarSuperficieOpaca(header);
    await page.getByRole('button', { name: 'Alternar tema' }).click();
    await esperarSuperficieOpaca(header);
  });

  test('aplica transparência leve após scroll somente no desktop', async ({
    page,
  }) => {
    await abrirSemCinema(page, 1440);
    const header = page.locator('header').first();
    await esperarSuperficieOpaca(header);

    await page.evaluate(() => window.scrollTo(0, 500));
    await expect
      .poll(() => header.getAttribute('class'))
      .toContain('jse-public-navbar--scrolled');
    const alphaDesktop = await alphaDaSuperficie(header);
    expect(alphaDesktop).toBeGreaterThanOrEqual(0.9);
    expect(alphaDesktop).toBeLessThan(1);

    await page.setViewportSize({ width: 390, height: 800 });
    await esperarSuperficieOpaca(header);
  });

  test('fecha drawer ao navegar', async ({ page }) => {
    await abrirSemCinema(page, 390);
    await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
    const drawer = page.getByRole('navigation', { name: 'Navegação completa' });
    await expect(drawer).toBeVisible();

    await drawer
      .getByRole('link', { name: 'Início', exact: true })
      .first()
      .click();
    await expect(drawer).toBeHidden();
  });

  test('fecha drawer ao ampliar para desktop', async ({ page }) => {
    await abrirSemCinema(page, 1024);
    const hamburger = page.getByRole('button', {
      name: 'Abrir menu',
      exact: true,
    });
    await hamburger.click();
    await expect(
      page.getByRole('navigation', { name: 'Navegação completa' }),
    ).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 800 });
    await expect(
      page.getByRole('navigation', { name: 'Navegação completa' }),
    ).toBeHidden();
    await expect(hamburger).toBeHidden();
    await expect(
      page.getByRole('navigation', { name: 'Navegação principal' }),
    ).toBeVisible();
  });
});
