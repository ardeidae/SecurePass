import AxeBuilder from '@axe-core/playwright';
import { expect, expectNoHorizontalOverflow, secret, test } from './fixtures';

const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';

test.describe('Chromium installation prompt', () => {
  test('the button is hidden until the browser allows installation', async ({ page }) => {
    await page.goto('./');
    await expect(secret(page)).toHaveAttribute('data-state', 'visible');
    await expect(page.locator('#install-open')).toBeHidden();
  });

  test('replays the browser prompt and hides the button once installed', async ({ page }) => {
    await page.goto('./');
    await expect(secret(page)).toHaveAttribute('data-state', 'visible');
    // Headless Chromium never fires beforeinstallprompt: simulate it.
    await page.evaluate(() => {
      const event = new Event('beforeinstallprompt', { cancelable: true });
      const w = window as unknown as { __prompted: number };
      w.__prompted = 0;
      Object.assign(event, {
        prompt: () => {
          w.__prompted += 1;
          return Promise.resolve();
        },
        userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
      });
      window.dispatchEvent(event);
    });
    const button = page.getByRole('button', { name: 'Installer' });
    await expect(button).toBeVisible();
    await button.click();
    expect(
      await page.evaluate(() => (window as unknown as { __prompted: number }).__prompted),
    ).toBe(1);
    await expect(page.locator('#toast-region')).toContainText('Application installée');
    await expect(page.locator('#install-open')).toBeHidden();
  });
});

test.describe('iOS help', () => {
  test.use({
    userAgent: IPHONE_UA,
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });

  test('shows the Share → Home Screen steps', async ({ page }) => {
    await page.goto('./');
    const button = page.getByRole('button', { name: 'Installer' });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    // The header still fits on a small screen, with the extra button.
    await expectNoHorizontalOverflow(page);

    await button.click();
    const dialog = page.getByRole('dialog', { name: 'Installer sur iPhone ou iPad' });
    await expect(dialog).toBeVisible();
    // The dialog is centred and fits in the screen.
    const box = await dialog.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 360).toBe(true);
    await expect(dialog).toContainText('Partager');
    await expect(dialog).toContainText("Sur l'écran d'accueil");
    const results = await new AxeBuilder({ page }).include('#ios-install-dialog').analyze();
    expect(results.violations).toEqual([]);
    await page.getByRole('button', { name: 'Fermer' }).click();
    await expect(dialog).toBeHidden();
  });

  test('offers nothing when already installed (standalone)', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { value: true });
    });
    await page.goto('./');
    await expect(secret(page)).toHaveAttribute('data-state', 'visible');
    await expect(page.locator('#install-open')).toBeHidden();
  });
});
