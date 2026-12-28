import AxeBuilder from '@axe-core/playwright';
import { expect, expectNoHorizontalOverflow, secret, test, waitForStrength } from './fixtures';

test.describe('language switch (French browser)', () => {
  test('translates the interface in place without regenerating the value', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await waitForStrength(page);
    const value = await secret(page).textContent();

    const picker = page.getByRole('combobox', { name: 'Langue de l’interface' });
    // The selector shows the current language.
    await expect(picker).toHaveValue('fr');
    await expect(picker.locator('option:checked')).toHaveText(/^(Français|FR)$/);
    await picker.selectOption('en');
    await expect(page.getByRole('combobox', { name: 'Interface language' })).toHaveValue('en');

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('SecurePass – Local and secure password generator');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Password generator');
    await expect(page.getByRole('tab', { name: 'Random' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Copy' })).toBeVisible();
    await expect(page.locator('#entropy-title')).toHaveText('Theoretical entropy');
    await expect(page.locator('#entropy-value')).toContainText(/bits · (Very high|High)/);
    await expect(page.locator('#random-pool-summary')).toContainText('characters (26 lowercase');
    await expect(page.locator('#toggle-visibility')).toHaveAccessibleName('Hide the password');
    // zxcvbn is asked again, in English.
    await expect(page.locator('#strength-detail')).toContainText('estimated guesses', {
      timeout: 20_000,
    });
    await expect(page.locator('#strength-label')).toHaveText(/\(\d\/4\)/);
    // Same value: switching language does not generate a new password.
    await expect(secret(page)).toHaveText(value ?? '');

    // The choice is kept.
    await page.waitForTimeout(400);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Password generator');
    await page.locator('#locale-select').selectOption('fr');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Générateur de mots de passe');
    await expect(page.locator('#entropy-title')).toHaveText('Entropie théorique');
  });

  test('translates errors, warnings and dialogs', async ({ page }) => {
    await page.goto('./');
    await page.locator('#locale-select').selectOption('en');
    await expect(page.getByRole('checkbox', { name: 'Lowercase a-z' })).toBeChecked();
    for (const category of ['lowercase', 'uppercase', 'digits', 'symbols']) {
      await page.locator(`[data-setting="random.${category}"]`).uncheck();
    }
    await expect(page.locator('#config-errors')).toContainText('Impossible configuration:');
    await expect(page.locator('#config-errors')).toContainText(
      'Select at least one character category.',
    );
    // The message follows the language even for an existing error.
    await page.locator('#locale-select').selectOption('fr');
    await expect(page.locator('#config-errors')).toContainText(
      'Sélectionnez au moins une catégorie de caractères.',
    );
    await page.locator('#locale-select').selectOption('en');

    await page.getByRole('button', { name: 'Privacy' }).click();
    const dialog = page.getByRole('dialog', { name: 'Privacy and security' });
    await expect(dialog).toContainText('What the app does');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
  });
});

test.describe('English browser', () => {
  test.use({ locale: 'en-US' });

  test('opens directly in English', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Password generator');
    await expect(page.locator('html')).not.toHaveClass(/i18n-pending/);
    await expect(page.locator('#locale-select')).toHaveValue('en');
    // The installed app gets the English name.
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      /manifest\.en\.webmanifest$/,
    );
    await expect(secret(page)).toHaveAttribute('data-state', 'visible');

    await page.getByRole('tab', { name: 'Username' }).click();
    await expect(page.locator('#entropy-title')).toHaveText('Possible combinations');
    await expect(page.locator('#entropy-value')).toContainText('million');
    await page.getByRole('button', { name: 'Generate' }).click();
    await expect(page.locator('#toast-region')).toContainText('New username generated.');
  });

  test('preloads the English catalogue with the application', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(new URL(request.url()).pathname));
    await page.goto('./');
    const catalogue = await page
      .locator('meta[name="securepass-locale"][content="en"]')
      .getAttribute('data-catalogue');
    expect(catalogue).toMatch(/\/assets\/en-[\w-]+\.js$/);
    await expect(page.locator(`link[rel="modulepreload"][href="${catalogue}"]`)).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Password generator');
    // Fetched once: the application imports the preloaded module.
    expect(requested.filter((path) => path === catalogue)).toHaveLength(1);
  });

  test('has no WCAG 2.2 AA violation in English', async ({ page }) => {
    await page.goto('./');
    await waitForStrength(page);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  test('the header still fits on small screens', async ({ page }) => {
    await page.goto('./');
    for (const width of [320, 360]) {
      await page.setViewportSize({ width, height: 800 });
      await expectNoHorizontalOverflow(page);
    }
  });
});

test('does not load the English catalogue for a French reader', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname));
  await page.goto('./');
  await waitForStrength(page);
  const catalogue = await page
    .locator('meta[name="securepass-locale"][content="en"]')
    .getAttribute('data-catalogue');
  await expect(page.locator('link[rel="modulepreload"]')).toHaveCount(0);
  expect(requested).not.toContain(catalogue);
});

test('translates the links and points to the manifest of the language', async ({ page }) => {
  await page.goto('./');
  await page.locator('#locale-select').selectOption('en');
  await expect(page.getByRole('link', { name: 'zxcvbn (opens in a new tab)' })).toBeVisible();
  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'Source code (opens in a new tab)' }),
  ).toBeVisible();
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    /manifest\.en\.webmanifest$/,
  );
  await page.locator('#locale-select').selectOption('fr');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    /\/manifest\.webmanifest$/,
  );
});

test('shows the current language, as a code on small screens', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('./');
  const picker = page.locator('#locale-select');
  await expect(picker.locator('option:checked')).toHaveText('FR');
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(picker.locator('option:checked')).toHaveText('Français');
});
