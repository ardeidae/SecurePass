/**
 * public/theme-init.js runs before the application, without modules: it duplicates
 * the language detection and the reading of the stored settings. These tests run it
 * in an isolated context and check that it agrees with the application.
 */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { detectLocale } from '../../src/i18n';
import { STORAGE_KEY } from '../../src/services/settings-storage';

const script = readFileSync('public/theme-init.js', 'utf8');

interface BootResult {
  readonly lang: string;
  readonly theme: string | undefined;
  readonly pending: boolean;
  readonly manifest: string;
}

/** Runs the script against minimal stand-ins for the browser objects it uses. */
function boot(languages: readonly string[], stored?: string): BootResult {
  const attributes = new Map<string, string>();
  const classes = new Set<string>();
  const root = {
    lang: 'fr',
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    classList: {
      add: (name: string) => classes.add(name),
      remove: (name: string) => classes.delete(name),
    },
  };
  let manifest = '/app/manifest.webmanifest';
  const link = {
    getAttribute: () => manifest,
    setAttribute: (_name: string, value: string) => {
      manifest = value;
    },
  };
  runInNewContext(script, {
    window: { localStorage: { getItem: (key: string) => (key === STORAGE_KEY ? stored : null) } },
    document: { documentElement: root, querySelector: () => link },
    navigator: { languages, language: languages[0] },
    setTimeout: () => 0,
  });
  return {
    lang: root.lang,
    theme: attributes.get('data-theme'),
    pending: classes.has('i18n-pending'),
    manifest,
  };
}

const settings = (value: unknown): string => JSON.stringify(value);

describe('theme-init.js', () => {
  it('uses the same storage key as the application', () => {
    expect(script).toContain(`'${STORAGE_KEY}'`);
  });

  it('detects the language exactly like the application', () => {
    for (const languages of [
      ['fr-FR'],
      ['fr-CA', 'en'],
      ['en-US'],
      ['de-DE', 'fr-BE'],
      ['de-DE', 'es-ES'],
      ['EN-gb'],
      [],
    ]) {
      expect(boot(languages).lang, languages.join(',')).toBe(detectLocale(languages));
    }
  });

  it('prefers the stored language, and ignores an invalid one', () => {
    expect(boot(['fr-FR'], settings({ locale: 'en' })).lang).toBe('en');
    expect(boot(['en-US'], settings({ locale: 'fr' })).lang).toBe('fr');
    expect(boot(['fr-FR'], settings({ locale: 'de' })).lang).toBe('fr');
    expect(boot(['en-US'], settings({ locale: '<script>' })).lang).toBe('en');
  });

  it('applies only valid themes', () => {
    expect(boot(['fr'], settings({ theme: 'dark' })).theme).toBe('dark');
    expect(boot(['fr'], settings({ theme: 'light' })).theme).toBe('light');
    expect(boot(['fr'], settings({ theme: 'auto' })).theme).toBeUndefined();
    expect(boot(['fr'], settings({ theme: 'evil' })).theme).toBeUndefined();
  });

  it('hides the French page until translated, and points to the English manifest', () => {
    expect(boot(['en-US'])).toMatchObject({
      pending: true,
      manifest: '/app/manifest.en.webmanifest',
    });
    expect(boot(['fr-FR'])).toMatchObject({
      pending: false,
      manifest: '/app/manifest.webmanifest',
    });
  });

  it('survives corrupted or oversized storage', () => {
    expect(boot(['en-US'], 'not json {').lang).toBe('en');
    expect(boot(['fr-FR'], settings({ locale: 'en', pad: 'x'.repeat(20_000) })).lang).toBe('fr');
  });
});
