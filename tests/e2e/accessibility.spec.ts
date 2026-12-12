import AxeBuilder from '@axe-core/playwright';
import { expect, secret, test, waitForStrength } from './fixtures';

const themes = ['light', 'dark'] as const;
const modes = ['Aléatoire', 'Phrase secrète', 'Identifiant'] as const;

for (const theme of themes) {
  test(`has no WCAG 2.2 AA violation (${theme} theme)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await page.goto('./');
    await waitForStrength(page);
    for (const mode of modes) {
      await page.getByRole('tab', { name: mode }).click();
      await expect(secret(page)).toHaveAttribute('data-state', 'visible');
      // Open the advanced section so that its controls are audited too.
      const summary = page.locator('[role="tabpanel"]:not([hidden]) summary:visible');
      if ((await summary.count()) > 0) await summary.click();
      await audit();
      if (mode === 'Aléatoire') {
        // The pronounceable variant of the random tab, advanced section open.
        await page.getByLabel('Prononçable').check();
        await page.locator('#random-pronounceable-options summary').click();
        await audit();
        await page.getByLabel('Prononçable').uncheck();
      }
    }

    async function audit(): Promise<void> {
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
      ).toEqual([]);
    }
  });
}

test('the privacy dialog is accessible', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Confidentialité' }).click();
  const results = await new AxeBuilder({ page }).include('#privacy-dialog').analyze();
  expect(results.violations).toEqual([]);
});

test('is fully usable with the keyboard', async ({ page }) => {
  await page.goto('./');
  // The skip link is the first focusable element.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Aller au générateur' })).toBeFocused();
  // Generate with the keyboard.
  const before = await secret(page).textContent();
  await page.getByRole('button', { name: 'Générer' }).focus();
  await page.keyboard.press('Enter');
  await expect(secret(page)).not.toHaveText(before ?? '');
  // Toggle visibility with the keyboard.
  await page.locator('#toggle-visibility').focus();
  await page.keyboard.press('Space');
  await expect(secret(page)).toHaveAttribute('data-state', 'masked');
  // Focus is visible.
  const outline = await page.evaluate(
    () => getComputedStyle(document.activeElement as Element).outlineStyle,
  );
  expect(outline).not.toBe('none');
});
