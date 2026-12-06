import { test as base, expect, type Page } from '@playwright/test';

/**
 * Shared fixture, applied to every test:
 *  - records every request and fails if one targets another origin;
 *  - fails on console errors, uncaught exceptions and CSP violations.
 */
export const test = base.extend<{ guard: undefined }>({
  guard: [
    async ({ page, baseURL }, use) => {
      const origin = new URL(baseURL ?? 'http://localhost:4173/').origin;
      const external: string[] = [];
      const errors: string[] = [];
      page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.protocol === 'data:' || url.protocol === 'blob:') return;
        if (url.origin !== origin) external.push(request.url());
      });
      page.context().on('request', (request) => {
        const url = new URL(request.url());
        if (url.protocol.startsWith('http') && url.origin !== origin) external.push(request.url());
      });
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await use(undefined);
      expect(external, 'no request to a third-party origin').toEqual([]);
      expect(errors, 'no console error, exception or CSP violation').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const secret = (page: Page) => page.locator('#secret-output');

/** Reads the current value through the copy button's clipboard spy. */
export async function installClipboardSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __copied: string[] };
    w.__copied = [];
    const clipboard = (navigator as Partial<Navigator>).clipboard;
    if (!clipboard) return;
    const original = clipboard.writeText.bind(clipboard);
    clipboard.writeText = async (text: string) => {
      w.__copied.push(text);
      await original(text);
    };
  });
}

export async function waitForStrength(page: Page): Promise<void> {
  await expect(page.locator('#strength-label')).toHaveText(/\(\d\/4\)/, { timeout: 20_000 });
}

/** Fails if an element sticks out of the real screen (mobile emulation may widen the layout). */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const width = page.viewportSize()?.width ?? 0;
  const overflowing = await page.evaluate((screenWidth) => {
    const out: string[] = [];
    for (const el of document.querySelectorAll('header *, main *')) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.right > screenWidth + 0.5 && !el.closest('dialog:not([open])')) {
        out.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${el.className}`);
      }
    }
    return out.slice(0, 5);
  }, width);
  expect(overflowing, `elements wider than ${width}px`).toEqual([]);
}
