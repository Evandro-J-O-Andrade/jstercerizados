import { expect, test, type Page } from '@playwright/test';

test.setTimeout(60000);

async function openServices(page: Page) {
  await page.goto('/servicos', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await expect(page.locator('.jse-services-premium')).toBeVisible({ timeout: 30000 });
  await expect(page).toHaveURL(/\/servicos$/);
}

test.describe('/servicos S4 visual contract', () => {
  test('renders the CMS continuation with filters, unique services, and a real CTA image', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openServices(page);
    const catalog = page.locator('[data-testid="services-catalog"]');
    await expect(catalog).toBeVisible({ timeout: 15000 });
    await expect(
      catalog.getByRole('heading', {
        name: 'Explore todas as nossas soluções',
      }),
    ).toBeVisible();
    await expect(
      catalog.getByRole('button', { name: 'Todos' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      catalog.getByRole('button', { name: 'Recursos Humanos' }),
    ).toBeVisible();
    await expect(
      catalog.getByRole('button', { name: 'Facilities' }),
    ).toBeVisible();
    await expect(
      catalog.getByRole('button', { name: 'Terceirização' }),
    ).toBeVisible();
    const serviceIds = await page
      .locator('[data-service-id]')
      .evaluateAll((cards) =>
        cards
          .map((card) => card.getAttribute('data-service-id'))
          .filter(Boolean),
      );
    expect(new Set(serviceIds).size).toBe(serviceIds.length);
    expect(serviceIds.length).toBeGreaterThan(0);
    await catalog.getByRole('button', { name: 'Recursos Humanos' }).click();
    await expect(
      catalog.getByRole('button', { name: 'Recursos Humanos' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(catalog.locator('[data-panel-category="rh"]')).toBeVisible();
    const ctaBackground = await page
      .locator('.s4-cta')
      .evaluate((element) => getComputedStyle(element).backgroundImage);
    expect(ctaBackground).toContain(
      '/images/jse-s4/cta-comercial-aperto-de-maos.webp',
    );
    expect(ctaBackground).not.toContain('/images/global/fallbacks/default.svg');
  });

  test('keeps featured cards complete and bounded on desktop', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1672, height: 941 });
    await openServices(page);
    await expect(page.locator('.jse-services-premium')).toBeVisible({
      timeout: 15000,
    });
    const cards = page.locator('.s4-panels .s4-card:not(.s4-card--catalog)');
    await expect(cards).toHaveCount(6);
    const cardMetrics = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        const image = element.querySelector('img');
        return {
          height: rect.height,
          width: rect.width,
          hasTitle: Boolean(element.querySelector('h3')?.textContent?.trim()),
          hasDescription: Boolean(
            element.querySelector('.s4-card__description')?.textContent?.trim(),
          ),
          imageLoaded: Boolean(
            image && image.complete && image.naturalWidth > 0,
          ),
        };
      }),
    );
    expect(cardMetrics.every((card) => card.width > 0)).toBe(true);
    expect(
      cardMetrics.every((card) => card.height > 0 && card.height <= 360),
    ).toBe(true);
    expect(
      cardMetrics.every(
        (card) => card.hasTitle && card.hasDescription && card.imageLoaded,
      ),
    ).toBe(true);
    const panelHeaders = await page
      .locator('.s4-panel__header-content')
      .evaluateAll((headers) =>
        headers.map((header) => {
          const icon = header.querySelector('.s4-panel__icon')?.getBoundingClientRect();
          const copy = header.querySelector('.s4-panel__heading')?.getBoundingClientRect();
          return {
            display: getComputedStyle(header).display,
            iconLeft: icon?.left,
            copyLeft: copy?.left,
          };
        }),
      );
    expect(panelHeaders).toHaveLength(2);
    expect(
      panelHeaders.every(
        (header) =>
          header.display === 'flex' &&
          (header.copyLeft ?? 0) > (header.iconLeft ?? 0),
      ),
    ).toBe(true);
    const cardTextMetrics = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const body = element.querySelector('.s4-card__body')?.getBoundingClientRect();
        const link = element.querySelector('.s4-card__link')?.getBoundingClientRect();
        return {
          bodyBottom: body?.bottom,
          linkBottom: link?.bottom,
          text: element.textContent?.trim() ?? '',
        };
      }),
    );
    expect(
      cardTextMetrics.every(
        (card) =>
          (card.linkBottom ?? 0) <= (card.bodyBottom ?? 0) + 1 &&
          card.text.length > 80,
      ),
    ).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1672);
  });

  test('keeps the page free of horizontal overflow on mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openServices(page);
    await expect(page.locator('.jse-services-premium')).toBeVisible({
      timeout: 15000,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      ),
    ).toBe(false);
    await expect(page.locator('.s4-panels')).toBeVisible();
    await expect(
      page.locator('[data-testid="services-catalog"]'),
    ).toBeVisible();
  });

  test('preserves the approved upper composition across breakpoints', async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1672, height: 941, columns: 2 },
      { width: 1440, height: 900, columns: 2 },
      { width: 970, height: 900, columns: 1 },
      { width: 390, height: 844, columns: 1 },
    ]) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await openServices(page);
      await expect(page.locator('.jse-services-premium')).toBeVisible({
        timeout: 15000,
      });
      const columns = await page
        .locator('.s4-panels')
        .evaluate(
          (element) =>
            getComputedStyle(element)
              .gridTemplateColumns.split(' ')
              .filter(Boolean).length,
        );
      expect(columns, `viewport ${viewport.width}px`).toBe(viewport.columns);
      await expect(
        page.locator('.s4-panels .s4-card:not(.s4-card--catalog)'),
      ).toHaveCount(6);
    }
  });

  test('keeps the hero banner full bleed instead of shrinking to half the viewport', async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1024, height: 768 },
      { width: 970, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await openServices(page);
      await expect(page.locator('.jse-services-premium')).toBeVisible({
        timeout: 15000,
      });
      const metrics = await page.locator('.s4-hero').evaluate((hero) => {
        const styles = getComputedStyle(hero);
        const imageUrl =
          styles.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1] ?? '';
        return {
          width: hero.getBoundingClientRect().width,
          imageUrl,
          backgroundSize: styles.backgroundSize,
          backgroundPosition: styles.backgroundPosition,
        };
      });
      expect(metrics.imageUrl).not.toBe('');
      expect(metrics.backgroundSize.split(',').at(-1)?.trim()).toBe('cover');
      expect(metrics.backgroundPosition).toMatch(/50%|center/);
      expect(metrics.width).toBeGreaterThan(0);
    }
  });
});
