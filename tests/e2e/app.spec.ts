import {
  expect,
  expectNoHorizontalOverflow,
  installClipboardSpy,
  secret,
  test,
  waitForStrength,
} from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(secret(page)).toHaveAttribute('data-state', 'visible');
});

test('generates a password on load with entropy and strength', async ({ page }) => {
  await expect(secret(page)).toHaveText(/^.{20}$/);
  await expect(page.locator('#entropy-value')).toContainText('bits');
  await waitForStrength(page);
});

test('regenerates a different password', async ({ page }) => {
  const first = await secret(page).textContent();
  await page.getByRole('button', { name: 'Générer' }).click();
  await expect(secret(page)).not.toHaveText(first ?? '');
});

test('navigates between the three modes', async ({ page }) => {
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveCount(3);

  await page.getByRole('tab', { name: 'Phrase secrète' }).click();
  await expect(page.getByRole('tab', { name: 'Phrase secrète' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('#panel-passphrase')).toBeVisible();
  await expect(page.locator('#panel-random')).toBeHidden();
  await expect(secret(page)).toHaveText(/^[A-Z][a-z]+(-[A-Z][a-z]+){5}$/);

  await expect(page.getByRole('tab')).toHaveCount(3);

  // Keyboard navigation (WAI-ARIA tabs pattern).
  await page.getByRole('tab', { name: 'Identifiant' }).focus();
  await page.keyboard.press('Home');
  await expect(page.getByRole('tab', { name: 'Aléatoire' })).toBeFocused();
  await expect(page.locator('#panel-random')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab', { name: 'Identifiant' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('masks and unmasks without changing the value', async ({ page }) => {
  const value = await secret(page).textContent();
  const toggle = page.locator('#toggle-visibility');
  await expect(toggle).toHaveAccessibleName('Masquer le mot de passe');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveAccessibleName('Afficher le mot de passe');
  await expect(secret(page)).toHaveText('•'.repeat(20));
  await toggle.click();
  await expect(secret(page)).toHaveText(value ?? '');
});

test('copies the exact value to the clipboard, even when masked', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write']);
  await installClipboardSpy(page);
  await page.reload();
  await expect(secret(page)).toHaveAttribute('data-state', 'visible');
  const value = await secret(page).textContent();
  await page.locator('#toggle-visibility').click();
  await page.getByRole('button', { name: 'Copier' }).click();
  await expect(page.getByRole('button', { name: 'Copié' })).toBeVisible();
  await expect(page.locator('#toast-region')).toContainText('Copié dans le presse-papiers');
  const copied = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
  expect(copied).toEqual([value]);
});

test('clears the password', async ({ page }) => {
  await page.getByRole('button', { name: 'Effacer le mot de passe' }).click();
  await expect(secret(page)).toHaveAttribute('data-state', 'empty');
  await expect(page.getByRole('button', { name: 'Copier' })).toBeDisabled();
});

test('applies settings and persists them, but never the password', async ({ page }) => {
  await page.locator('#random-length').fill('32');
  await page.locator('#random-length').press('Enter');
  await expect(secret(page)).toHaveText(/^.{32}$/);
  await page.getByLabel('Nombre minimum de chiffres').fill('10');
  await page.getByLabel('Nombre minimum de chiffres').press('Tab');
  await expect
    .poll(async () => ((await secret(page).textContent()) ?? '').replace(/\D/g, '').length)
    .toBeGreaterThanOrEqual(10);
  const value = (await secret(page).textContent()) ?? '';

  await page.waitForTimeout(400); // Debounced save.
  const storage = await page.evaluate(async () => ({
    local: Object.entries(localStorage as Record<string, string>),
    session: sessionStorage.length,
    idb: (await indexedDB.databases()).length,
  }));
  expect(storage.session).toBe(0);
  expect(storage.idb).toBe(0);
  expect(storage.local.map(([k]) => k)).toEqual(['securepass.settings']);
  expect(storage.local[0]?.[1]).not.toContain(value);
  expect(JSON.parse(storage.local[0]?.[1] ?? '{}') as unknown).toMatchObject({
    version: 1,
    random: { length: 32, minDigits: 10 },
  });

  await page.reload();
  await expect(page.locator('#random-length')).toHaveValue('32');
  await expect(secret(page)).toHaveText(/^.{32}$/);
  await expect(secret(page)).not.toHaveText(value);
});

test('shows an explicit error for an impossible configuration', async ({ page }) => {
  await page.locator('#random-length').fill('8');
  await page.locator('#random-length').press('Enter');
  await page.getByLabel('Nombre minimum de chiffres').fill('9');
  await page.getByLabel('Nombre minimum de chiffres').press('Tab');
  await expect(page.getByRole('alert')).toContainText('dépasse la longueur');
  await expect(secret(page)).toHaveAttribute('data-state', 'empty');
});

test('disabling a category disables its minimum', async ({ page }) => {
  await page.getByLabel('Chiffres 0-9').uncheck();
  await expect(page.getByLabel('Nombre minimum de chiffres')).toBeDisabled();
  await expect(secret(page)).toHaveText(/^\D{20}$/);
});

test('excludes ambiguous characters from the advanced options', async ({ page }) => {
  await page.getByLabel(/caractères\s+ambigus/).check();
  await page.locator('#random-length').fill('128');
  await page.locator('#random-length').press('Enter');
  await expect(secret(page)).toHaveText(/^[^0O1lI5S8B]{128}$/);
  await page.locator('#random-classic-options summary').click();
  await page.getByLabel('Caractères spéciaux autorisés').fill('#');
  await expect(secret(page)).toHaveText(/^[A-Za-z2-9#]{128}$/);
});

test('shows the character pool actually used', async ({ page }) => {
  const summary = page.locator('#random-pool-summary');
  const chars = page.locator('#random-pool-chars');
  await expect(summary).toHaveText(
    '85 caractères (26 minuscules · 26 majuscules · 10 chiffres · 23 spéciaux)',
  );
  await page.locator('#random-classic-options summary').click();

  // Exclusions are case-sensitive and win over the allowed special characters.
  await page.getByLabel('Caractères à exclure', { exact: true }).fill('a(');
  await expect(summary).toHaveText(
    '83 caractères (25 minuscules · 26 majuscules · 10 chiffres · 22 spéciaux)',
  );
  await expect(chars).not.toContainText('a');
  await expect(chars).not.toContainText('(');
  await expect(chars).toContainText('A');

  // The custom alphabet adds characters in its own category.
  await page.getByLabel('Ajouter un alphabet personnalisé').check();
  // While it is still empty, it is ignored: the character set and the value are unchanged.
  await expect(summary).toHaveText(
    '83 caractères (25 minuscules · 26 majuscules · 10 chiffres · 22 spéciaux)',
  );
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(secret(page)).not.toHaveAttribute('data-state', 'empty');
  await page.getByLabel('Alphabet personnalisé', { exact: true }).fill('éñb');
  await expect(summary).toHaveText(
    '85 caractères (25 minuscules · 26 majuscules · 10 chiffres · 22 spéciaux · 2 personnalisés)',
  );
});

test('refuses letters in the special characters and points to the custom alphabet', async ({
  page,
}) => {
  await page.locator('#random-classic-options summary').click();
  await page.getByLabel('Caractères spéciaux autorisés').fill('!é');
  await expect(page.getByRole('alert')).toContainText('alphabet personnalisé');
  await expect(secret(page)).toHaveAttribute('data-state', 'empty');
  await expect(page.locator('#random-pool-summary')).toHaveText('aucun (configuration impossible)');
  await page.getByLabel('Caractères spéciaux autorisés').fill('!€§');
  await expect(secret(page)).toHaveAttribute('data-state', 'visible');
  await expect(page.locator('#config-warnings')).toContainText('non ASCII');
});

test('the "Prononçable" box switches the random tab to syllables', async ({ page }) => {
  const box = page.getByLabel('Prononçable');
  await expect(box).not.toBeChecked();
  await expect(page.locator('#random-classic-options')).toBeVisible();
  await expect(page.locator('#random-pronounceable-options')).toBeHidden();
  await expect(page.locator('#pronounceable-note')).toBeHidden();

  await box.check();
  await expect(page.locator('#random-classic-options')).toBeHidden();
  await expect(page.locator('#random-pronounceable-options')).toBeVisible();
  await expect(page.locator('#pronounceable-note')).toBeVisible();
  await expect(secret(page)).toHaveText(/^[A-Za-z].{13}$/);

  await page.locator('#pronounceable-length').fill('20');
  await page.locator('#pronounceable-length').press('Enter');
  await expect(secret(page)).toHaveText(/^[A-Za-z].{19}$/);
  await expect(page.getByRole('tab', { name: 'Aléatoire' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  // The choice is kept, and the note only concerns the random tab.
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByLabel('Prononçable')).toBeChecked();
  await expect(secret(page)).toHaveText(/^[A-Za-z].{19}$/);
  await page.getByRole('tab', { name: 'Phrase secrète' }).click();
  await expect(page.locator('#pronounceable-note')).toBeHidden();

  // Unchecked: back to the classic random password with its own settings.
  await page.getByRole('tab', { name: 'Aléatoire' }).click();
  await page.getByLabel('Prononçable').uncheck();
  await expect(secret(page)).toHaveText(/^.{20}$/);
  await expect(page.locator('#random-pool')).toBeVisible();
});

test('configures the passphrase', async ({ page }) => {
  await page.getByRole('tab', { name: 'Phrase secrète' }).click();
  await page.locator('#passphrase-words').fill('4');
  await page.locator('#passphrase-words').press('Enter');
  await page.getByLabel('Séparateur', { exact: true }).selectOption({ label: 'Point (.)' });
  await page.getByLabel('Capitalisation').selectOption('lower');
  await page.getByLabel('Ajouter un chiffre').check();
  await expect(secret(page)).toHaveText(/^[a-z0-9]+(\.[a-z0-9]+){3}$/);
  await expect(secret(page)).toHaveText(/\d/);
  await page
    .locator('[role="tabpanel"]:not([hidden])')
    .getByLabel('Langue du dictionnaire')
    .selectOption('en');
  await expect(secret(page)).toHaveText(/^[a-z0-9]+(\.[a-z0-9]+){3}$/);
});

test('resets the settings', async ({ page }) => {
  await page.locator('#random-length').fill('64');
  await page.locator('#random-length').press('Enter');
  await page.getByRole('radio', { name: 'Sombre' }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Réinitialiser les réglages' }).click();
  await expect(page.locator('#random-length')).toHaveValue('20');
  await expect(secret(page)).toHaveText(/^.{20}$/);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('switches themes immediately and remembers the choice', async ({ page }) => {
  const html = page.locator('html');
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.getByRole('radio', { name: 'Sombre' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect.poll(background).toBe('rgb(15, 17, 21)');
  await page.getByRole('radio', { name: 'Clair' }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect.poll(background).toBe('rgb(246, 247, 249)');
  await page.waitForTimeout(400);
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.getByRole('radio', { name: 'Automatique' }).click();
  await expect(html).not.toHaveAttribute('data-theme', /.+/);
});

test('follows the system theme in automatic mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(15, 17, 21)');
});

test('masks the result at startup when configured', async ({ page }) => {
  await page.getByLabel('Masquer le résultat au démarrage').check();
  await page.waitForTimeout(400);
  await page.reload();
  await expect(secret(page)).toHaveAttribute('data-state', 'masked');
});

test('opens and closes the privacy dialog', async ({ page }) => {
  await page.getByRole('button', { name: 'Confidentialité' }).click();
  const dialog = page.getByRole('dialog', { name: 'Confidentialité et sécurité' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('links zxcvbn and the source code, in a new tab', async ({ page }) => {
  for (const [link, href] of [
    [
      page.getByRole('link', { name: 'zxcvbn (nouvel onglet)' }),
      'https://github.com/zxcvbn-ts/zxcvbn',
    ],
    [
      page.getByRole('contentinfo').getByRole('link', { name: 'Code source (nouvel onglet)' }),
      'https://github.com/ardeidae/SecurePass',
    ],
  ] as const) {
    await expect(link).toHaveAttribute('href', href);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});

test('has no horizontal overflow (responsive)', async ({ page }) => {
  await expectNoHorizontalOverflow(page);
  for (const width of [320, 360, 375, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await expectNoHorizontalOverflow(page);
  }
});
