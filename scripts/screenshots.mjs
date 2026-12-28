// Captures the README screenshots from the production build, with the English interface.
// Usage: npm run build && npx vite preview (in another terminal) && node scripts/screenshots.mjs
import { chromium } from '@playwright/test';

const URL = process.env.SCREENSHOT_URL ?? 'http://localhost:4173/';
const browser = await chromium.launch();
const shots = [
  { file: 'desktop-light.png', viewport: { width: 1280, height: 900 }, scheme: 'light' },
  { file: 'desktop-dark.png', viewport: { width: 1280, height: 900 }, scheme: 'dark' },
  {
    file: 'mobile-passphrase.png',
    viewport: { width: 390, height: 844 },
    scheme: 'light',
    mode: 'Passphrase',
    mobile: true,
  },
  {
    file: 'desktop-username.png',
    viewport: { width: 1280, height: 900 },
    scheme: 'light',
    mode: 'Username',
  },
];
for (const shot of shots) {
  const context = await browser.newContext({
    viewport: shot.viewport,
    colorScheme: shot.scheme,
    reducedMotion: 'reduce',
    locale: 'en-US',
    deviceScaleFactor: shot.mobile ? 2 : 1,
    isMobile: shot.mobile ?? false,
  });
  const page = await context.newPage();
  await page.goto(URL);
  // The strength estimate is ready once the worker answered for the first password.
  await page.locator('#strength-label').filter({ hasText: /\/4/ }).waitFor({ timeout: 20_000 });
  /** Runs an action, then waits for the new value (word lists load asynchronously). */
  const andWaitForNewValue = async (action) => {
    const previous = await page.locator('#secret-output').textContent();
    await action();
    await page.waitForFunction(
      (before) => document.querySelector('#secret-output')?.textContent !== before,
      previous,
    );
  };
  if (shot.mode) {
    await andWaitForNewValue(() => page.getByRole('tab', { name: shot.mode }).click());
    // Words from the English dictionary, to match the interface.
    const dictionary = page
      .locator('[role="tabpanel"]:not([hidden])')
      .getByLabel('Dictionary language');
    if ((await dictionary.count()) > 0) {
      await andWaitForNewValue(() => dictionary.selectOption('en'));
    }
    // Usernames have no strength estimate.
    if (await page.locator('#strength-estimate').isVisible()) {
      await page.locator('#strength-label').filter({ hasText: /\/4/ }).waitFor({ timeout: 20_000 });
    }
  }
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `docs/screenshots/${shot.file}` });
  await context.close();
  console.log(`docs/screenshots/${shot.file}`);
}
await browser.close();
