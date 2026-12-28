/**
 * public/theme-init.js runs before the application, without modules: it duplicates
 * the language detection and the reading of the stored settings. These tests run it
 * in an isolated context, with the locale tags of the build, and check that it agrees
 * with the application.
 */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { detectLocale } from '../../src/i18n';
import { DEFAULT_LOCALE, LOCALES, PAGE_LOCALE, type Locale } from '../../src/i18n/locales';
import { STORAGE_KEY } from '../../src/services/settings-storage';

const script = readFileSync('public/theme-init.js', 'utf8');

interface BootResult {
  readonly lang: string;
  readonly theme: string | undefined;
  readonly pending: boolean;
  readonly manifest: string;
  /** URLs preloaded with `<link rel="modulepreload">`. */
  readonly preloads: readonly string[];
}

const catalogueUrl = (locale: Locale): string => `/app/assets/${locale}-hash.js`;

/** The `<meta name="securepass-locale">` tags written by vite.config.ts. */
const buildTags = LOCALES.map((locale) => {
  const attrs: Record<string, string> = { content: locale };
  if (locale === DEFAULT_LOCALE) attrs['data-default'] = '';
  if (locale !== PAGE_LOCALE) attrs['data-catalogue'] = catalogueUrl(locale);
  return attrs;
});

/** Runs the script against minimal stand-ins for the browser objects it uses. */
function boot(
  languages: readonly string[],
  stored?: string,
  tags: readonly Record<string, string>[] = buildTags,
): BootResult {
  const attributes = new Map<string, string>();
  const classes = new Set<string>();
  const root = {
    lang: PAGE_LOCALE as string,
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
  const metas = tags.map((attrs) => ({
    getAttribute: (name: string) => attrs[name] ?? null,
    hasAttribute: (name: string) => name in attrs,
  }));
  const appended: { rel: string; href: string }[] = [];
  runInNewContext(script, {
    window: { localStorage: { getItem: (key: string) => (key === STORAGE_KEY ? stored : null) } },
    document: {
      documentElement: root,
      head: { appendChild: (element: { rel: string; href: string }) => appended.push(element) },
      createElement: () => ({ rel: '', href: '' }),
      querySelector: () => link,
      querySelectorAll: (selector: string) =>
        selector === 'meta[name="securepass-locale"]' ? metas : [],
    },
    navigator: { languages, language: languages[0] },
    setTimeout: () => 0,
  });
  return {
    lang: root.lang,
    theme: attributes.get('data-theme'),
    pending: classes.has('i18n-pending'),
    manifest,
    preloads: appended.filter((element) => element.rel === 'modulepreload').map((e) => e.href),
  };
}

const settings = (value: unknown): string => JSON.stringify(value);

describe('theme-init.js', () => {
  it('runs on a page written in the reference language', () => {
    expect(readFileSync('index.html', 'utf8')).toContain(`<html lang="${PAGE_LOCALE}">`);
  });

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

  it('preloads the catalogue of the chosen language only', () => {
    expect(boot(['en-US']).preloads).toEqual([catalogueUrl('en')]);
    expect(boot(['fr-FR'], settings({ locale: 'en' })).preloads).toEqual([catalogueUrl('en')]);
    expect(boot(['fr-FR']).preloads).toEqual([]);
    expect(boot(['en-US'], settings({ locale: 'fr' })).preloads).toEqual([]);
  });

  it('only knows the locales listed in the page', () => {
    // Without the tags (development build), English is still supported but not preloaded.
    const devTags = LOCALES.map((locale) =>
      locale === DEFAULT_LOCALE ? { content: locale, 'data-default': '' } : { content: locale },
    );
    expect(boot(['en-US'], undefined, devTags)).toMatchObject({ lang: 'en', preloads: [] });
    // A page listing no locale stays in its own language.
    expect(boot(['en-US'], settings({ locale: 'en' }), [])).toMatchObject({
      lang: 'fr',
      pending: false,
      preloads: [],
    });
  });

  it('survives corrupted or oversized storage', () => {
    expect(boot(['en-US'], 'not json {').lang).toBe('en');
    expect(boot(['fr-FR'], settings({ locale: 'en', pad: 'x'.repeat(20_000) })).lang).toBe('fr');
  });
});
