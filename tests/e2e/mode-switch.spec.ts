import { expect, secret, test } from './fixtures';

test.describe('while the word list loads', () => {
  // Routes cannot intercept requests answered by the service worker.
  test.use({ serviceWorkers: 'block' });

  test('labels switch together with the new value', async ({ page }) => {
    // Hold the word list chunks: the previous value stays displayed meanwhile.
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(/\/assets\/(fr|en)-[\w-]+\.js$/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('./');
    await page.getByRole('tab', { name: 'Aléatoire' }).click();
    await expect(secret(page)).toHaveAttribute('data-state', 'visible');
    const password = await secret(page).textContent();

    await page.getByRole('tab', { name: 'Identifiant' }).click();
    await expect(secret(page)).toHaveText(password ?? '');
    await expect(page.locator('#entropy-title')).toHaveText('Entropie théorique');
    release();
    await expect(secret(page)).toHaveText(/^[A-Z][a-z]+\d{4}$/);
    await expect(page.locator('#entropy-title')).toHaveText('Combinaisons possibles');
  });
});
