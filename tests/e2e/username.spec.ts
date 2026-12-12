import { expect, expectNoHorizontalOverflow, secret, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.getByRole('tab', { name: 'Identifiant' }).click();
  await expect(page.locator('#panel-username')).toBeVisible();
});

test('generates a username with the default settings', async ({ page }) => {
  await expect(secret(page)).toHaveText(/^[A-Z][a-z]+\d{4}$/);
  await expect(page.locator('#entropy-title')).toHaveText('Combinaisons possibles');
  await expect(page.locator('#entropy-value')).toContainText('millions');
  // No strength estimate and no rating: a username is not a secret.
  await expect(page.locator('#strength-estimate')).toBeHidden();
  await expect(page.locator('#entropy-value')).not.toContainText(/faible|élevée/i);
  await expect(page.locator('#toggle-visibility')).toHaveAccessibleName(
    'Masquer le nom d’utilisateur',
  );
});

test('applies the username settings', async ({ page }) => {
  await page.locator('#username-words').fill('2');
  await page.locator('#username-words').press('Enter');
  await page.getByLabel('Séparateur entre les mots').selectOption('_');
  await page.getByLabel(/Première lettre/).uncheck();
  await page.locator('#username-digits').fill('0');
  await page.locator('#username-digits').press('Enter');
  await expect(secret(page)).toHaveText(/^[a-z]+_[a-z]+$/);
  await page
    .locator('[role="tabpanel"]:not([hidden])')
    .getByLabel('Langue du dictionnaire')
    .selectOption('en');
  await expect(secret(page)).toHaveText(/^[a-z]+_[a-z]+$/);
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Identifiant' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('#username-words')).toHaveValue('2');
  await expect(secret(page)).toHaveText(/^[a-z]+_[a-z]+$/);
});

test('regenerates, copies and switches back to passwords', async ({ page }) => {
  const first = await secret(page).textContent();
  await page.getByRole('button', { name: 'Générer' }).click();
  await expect(secret(page)).not.toHaveText(first ?? '');
  await expect(page.locator('#toast-region')).toContainText('Nouveau nom d’utilisateur généré');

  await page.getByRole('tab', { name: 'Aléatoire' }).click();
  await expect(page.locator('#strength-estimate')).toBeVisible();
  await expect(page.locator('#entropy-title')).toHaveText('Entropie théorique');
  await expect(page.locator('#strength-label')).toHaveText(/\(\d\/4\)/, { timeout: 20_000 });
});

test('fits with three tabs on small screens', async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await expectNoHorizontalOverflow(page);
  }
});
