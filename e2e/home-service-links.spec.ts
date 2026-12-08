import { expect, test } from '@playwright/test';

const cards = [
  ['Limpeza', 'facilities'],
  ['Controlador de acesso', 'controle-acesso'],
  ['Portaria', 'portaria'],
  ['Zeladoria', 'zeladoria-manutencao'],
  ['Jardinagem', 'jardinagem'],
] as const;

for (const [label, slug] of cards) {
  test(`Home: ${label} abre o serviço pelo card e pela URL direta`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      localStorage.setItem('jst_intro_complete', '1');
    });
    const path = `/servicos/${slug}`;
    await page.goto('/');
    const card = page.getByRole('link').filter({
      has: page.getByRole('heading', { name: label, exact: true }),
    });
    await expect(card).toHaveAttribute('href', path);
    await card.getByText('Saiba mais', { exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}/?$`));
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(new RegExp(`${path}/?$`));
  });
}
