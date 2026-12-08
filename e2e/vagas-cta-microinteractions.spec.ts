import { expect, test, type Locator, type Page } from '@playwright/test';

const CTA_SELECTORS = [
  '.jse-vp__button--primary',
  '.jse-vp__card-apply',
] as const;

async function mountCtaFixtures(page: Page) {
  await page.setContent(`
    <div id="cta-contract-fixture" class="jse-vp">
      <button class="jse-vp__button jse-vp__button--primary" type="button">
        Cadastrar currículo
      </button>
      <a class="jse-vp__card-apply" href="#candidatura">Candidatar-se</a>
    </div>
  `);
  await page.addStyleTag({ path: 'src/components/vagas/vacancy-portal.css' });
}

async function computed(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const matrix = new DOMMatrix(style.transform);
    return {
      backgroundImage: style.backgroundImage,
      backgroundSize: style.backgroundSize,
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
      scaleX: matrix.a,
      transform: style.transform,
      transitionDuration: style.transitionDuration,
      translateY: matrix.m42,
    };
  });
}

for (const selector of CTA_SELECTORS) {
  test(`${selector} oferece preenchimento, elevação, foco e active`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await mountCtaFixtures(page);
    const cta = page.locator(selector);

    const normal = await computed(cta);
    expect(normal.backgroundImage).toContain('linear-gradient');
    expect(normal.backgroundSize).toBe('0% 100%');
    expect(normal.transitionDuration).toContain('0.32s');

    await cta.hover();
    await expect
      .poll(async () => (await computed(cta)).backgroundSize)
      .toBe('100% 100%');
    const hovered = await computed(cta);
    expect(hovered.boxShadow).not.toBe('none');
    expect(hovered.translateY).toBeCloseTo(-2, 1);

    await mountCtaFixtures(page);
    const keyboardCta = page.locator(selector);
    await page.keyboard.press('Tab');
    if (selector === '.jse-vp__card-apply') {
      await page.keyboard.press('Tab');
    }
    await expect(keyboardCta).toBeFocused();
    expect((await computed(keyboardCta)).outlineStyle).not.toBe('none');

    await cta.hover();
    await page.mouse.down();
    expect((await computed(cta)).scaleX).toBeCloseTo(0.98, 2);
    await page.mouse.up();
  });

  test(`${selector} respeita reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mountCtaFixtures(page);
    const cta = page.locator(selector);

    await cta.hover();
    const reduced = await computed(cta);
    expect(reduced.transitionDuration).toBe('0s');
    expect(reduced.transform).toBe('none');
  });
}
