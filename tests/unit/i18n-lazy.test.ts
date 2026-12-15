import { describe, expect, it } from 'vitest';
import { getLocale, isLocaleLoaded, loadLocale, setLocale, t } from '../../src/i18n';

// Own file: module state is fresh, so nothing has loaded the English catalogue yet.
describe('lazy English catalogue', () => {
  it('is loaded on demand only, and required before switching', async () => {
    expect(isLocaleLoaded('fr')).toBe(true);
    expect(isLocaleLoaded('en')).toBe(false);
    expect(setLocale('en')).toBe(false);
    expect(getLocale()).toBe('fr');
    await loadLocale('en');
    expect(setLocale('en')).toBe(true);
    expect(t('action.copy')).toBe('Copy');
    await loadLocale('en'); // Idempotent.
    expect(setLocale('fr')).toBe(true);
  });
});
