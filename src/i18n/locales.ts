/**
 * Supported locales, without any catalogue: also read by vite.config.ts, which lists
 * them in the page for public/theme-init.js.
 *
 * To add a language: its catalogue (typed against fr.ts), an entry here, in the loaders
 * of ./index.ts and in the maps keyed by `Locale` (the compiler points them out), and
 * public/manifest.<locale>.webmanifest.
 */
export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Language of index.html and of the reference catalogue, the only one bundled. */
export const PAGE_LOCALE = 'fr' satisfies Locale;

/** Interface language when the browser prefers none of the supported ones. */
export const DEFAULT_LOCALE = 'en' satisfies Locale;
