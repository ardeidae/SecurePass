/**
 * Minimal, dependency-free internationalization: French (reference) and English.
 *
 * The current locale is module state, so that the DOM-free core engine can
 * produce its messages with `t()` without receiving the locale everywhere.
 * French is bundled with the application; every other catalogue is a separate
 * chunk, loaded (and precached for offline use) only when needed, and preloaded
 * by public/theme-init.js for the detected language.
 */
import { fr } from './fr';
import { DEFAULT_LOCALE, LOCALES, PAGE_LOCALE, type Locale } from './locales';

export { LOCALES, type Locale } from './locales';

type Messages = typeof fr;
export type MessageKey = keyof Messages;
type Params<K extends MessageKey> = Messages[K] extends (params: infer P) => string
  ? [params: P]
  : [];

const catalogues: Partial<Record<Locale, Messages>> = { [PAGE_LOCALE]: fr };

/** One lazily loaded chunk per catalogue, except the bundled reference. */
const loaders: Record<Exclude<Locale, typeof PAGE_LOCALE>, () => Promise<Messages>> = {
  en: async () => (await import('./en')).en,
};
const INTL_LOCALES: Record<Locale, string> = { fr: 'fr-FR', en: 'en-US' };

let current: Locale = PAGE_LOCALE;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Locale from the browser preferences: the first supported one, English otherwise. */
export function detectLocale(languages: readonly string[] | undefined): Locale {
  for (const language of languages ?? []) {
    const base = language.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

/** Loads the catalogue of a locale. Must be awaited before `setLocale(locale)`. */
export async function loadLocale(locale: Locale): Promise<void> {
  if (locale === PAGE_LOCALE || catalogues[locale]) return;
  catalogues[locale] = await loaders[locale]();
}

export function isLocaleLoaded(locale: Locale): boolean {
  return catalogues[locale] !== undefined;
}

export function getLocale(): Locale {
  return current;
}

/** BCP 47 tag for Intl formatting. */
export function intlLocale(): string {
  return INTL_LOCALES[current];
}

/** Switches to a loaded locale. Returns false (and keeps the current one) otherwise. */
export function setLocale(locale: Locale): boolean {
  if (!isLocale(locale) || !isLocaleLoaded(locale)) return false;
  current = locale;
  return true;
}

function catalogue(locale: Locale): Messages {
  const messages = catalogues[locale];
  if (!messages) throw new Error(`Locale not loaded: ${locale}`);
  return messages;
}

/** Message in a given (loaded) locale, whatever the current one. */
export function translate<K extends MessageKey>(
  locale: Locale,
  key: K,
  ...params: Params<K>
): string {
  const entry: unknown = catalogue(locale)[key];
  if (typeof entry === 'function') return (entry as (p: unknown) => string)(params[0]);
  return entry as string;
}

/** Message in the current locale. */
export function t<K extends MessageKey>(key: K, ...params: Params<K>): string {
  return translate(current, key, ...params);
}

export function hasMessage(key: string): key is MessageKey {
  return Object.hasOwn(fr, key);
}
