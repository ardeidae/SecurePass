/**
 * Minimal, dependency-free internationalization: French (reference) and English.
 *
 * The current locale is module state, so that the DOM-free core engine can
 * produce its messages with `t()` without receiving the locale everywhere.
 * French is bundled with the application; English is a separate chunk, loaded
 * (and precached for offline use) only when needed.
 */
import { fr } from './fr';

export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

type Messages = typeof fr;
export type MessageKey = keyof Messages;
type Params<K extends MessageKey> = Messages[K] extends (params: infer P) => string
  ? [params: P]
  : [];

const catalogues: Partial<Record<Locale, Messages>> = { fr };
const INTL_LOCALES: Record<Locale, string> = { fr: 'fr-FR', en: 'en-US' };

let current: Locale = 'fr';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Locale from the browser preferences: French for any `fr*`, English otherwise. */
export function detectLocale(languages: readonly string[] | undefined): Locale {
  for (const language of languages ?? []) {
    const base = language.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return 'en';
}

/** Loads the catalogue of a locale. Must be awaited before `setLocale(locale)`. */
export async function loadLocale(locale: Locale): Promise<void> {
  if (catalogues[locale]) return;
  if (locale === 'en') catalogues.en = (await import('./en')).en;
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
