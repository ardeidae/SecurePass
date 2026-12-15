import { expect, secret, test, waitForStrength } from './fixtures';

for (const [file, lang] of [
  ['manifest.webmanifest', 'fr'],
  ['manifest.en.webmanifest', 'en-US'],
] as const) {
  test(`serves a complete web app manifest (${lang})`, async ({ request }) => {
    const response = await request.get(`./${file}`);
    expect(response.ok()).toBe(true);
    const manifest = (await response.json()) as Record<string, unknown>;
    expect(manifest.lang).toBe(lang);
    expect(manifest.id).toBe('./'); // Same app whatever the language.
    expect(manifest).toMatchObject({
      short_name: 'SecurePass',
      display: 'standalone',
      start_url: './',
    });
    const icons = manifest.icons as { src: string; sizes: string; purpose: string }[];
    expect(icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);
    for (const icon of icons) expect((await request.get(`./${icon.src}`)).ok()).toBe(true);
  });
}

test('sends the security headers', async ({ request }) => {
  const response = await request.get('./');
  const headers = response.headers();
  expect(headers['content-security-policy']).toContain("default-src 'none'");
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['content-security-policy']).not.toContain('unsafe');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('no-referrer');
  expect(headers['permissions-policy']).toContain('camera=()');
  expect(headers['strict-transport-security']).toContain('max-age=');
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Visit once more so that the page is controlled, then cut the network.
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await context.setOffline(true);

  await page.reload();
  await expect(secret(page)).toHaveText(/^.{20}$/);
  await waitForStrength(page); // zxcvbn dictionaries come from the cache.
  await page.getByRole('tab', { name: 'Phrase secrète' }).click(); // Word list from the cache.
  await expect(secret(page)).toHaveText(/^[A-Z][a-z]+(-[A-Z][a-z]+){5}$/);

  // The cache only holds static build files, never generated values.
  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      urls.push(...(await cache.keys()).map((r) => r.url));
    }
    return urls;
  });
  const value = (await secret(page).textContent()) ?? '';
  expect(cached.length).toBeGreaterThan(5);
  for (const url of cached) {
    expect(url).not.toContain(value);
    expect(new URL(url).search).toBe('');
  }
  await context.setOffline(false);
});
