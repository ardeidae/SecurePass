/**
 * Persistence of user preferences — and ONLY preferences.
 *
 * Generated passwords, passphrases, history and clipboard contents are never
 * stored. The saved object is rebuilt field by field from a whitelist, so nothing
 * else can leak into storage. Data read back is treated as untrusted: every field
 * is validated, and invalid values fall back to defaults.
 */
import { DEFAULT_SYMBOLS, LENGTH_MAX, LENGTH_MIN } from '../core/password-generator';
import {
  PASSPHRASE_DEFAULT_SYMBOLS,
  SEPARATOR_MAX,
  WORD_COUNT_MAX,
  WORD_COUNT_MIN,
} from '../core/passphrase-generator';
import {
  PRONOUNCEABLE_DEFAULT_SYMBOLS,
  PRONOUNCEABLE_LENGTH_MAX,
  PRONOUNCEABLE_LENGTH_MIN,
} from '../core/pronounceable-generator';
import {
  USERNAME_DIGITS_MAX,
  USERNAME_SEPARATORS,
  USERNAME_WORDS_MAX,
  USERNAME_WORDS_MIN,
} from '../core/username-generator';
import { GENERATOR_MODES } from '../types/generator';
import { LOCALES, detectLocale } from '../i18n';
import {
  SETTINGS_SCHEMA_VERSION,
  type Capitalization,
  type PassphraseOptions,
  type PronounceableOptions,
  type RandomPasswordOptions,
  type Settings,
  type ThemePreference,
  type UsernameOptions,
  type WordlistLanguage,
} from '../types/settings';
import {
  isPlainObject,
  sanitizeBoolean,
  sanitizeEnum,
  sanitizeInt,
  sanitizeString,
} from '../utils/validation';

/** Keep in sync with public/theme-init.js. */
export const STORAGE_KEY = 'securepass.settings';

const THEMES: readonly ThemePreference[] = ['light', 'dark', 'auto'];
const LANGUAGES: readonly WordlistLanguage[] = ['fr', 'en'];
const CAPITALIZATIONS: readonly Capitalization[] = ['lower', 'title', 'upper', 'random'];

export function defaultSettings(): Settings {
  return {
    version: SETTINGS_SCHEMA_VERSION,
    theme: 'auto',
    locale: detectLocale(typeof navigator === 'undefined' ? undefined : navigator.languages),
    mode: 'random',
    maskByDefault: false,
    random: {
      length: 20,
      lowercase: true,
      uppercase: true,
      digits: true,
      symbols: true,
      symbolSet: DEFAULT_SYMBOLS,
      useCustomAlphabet: false,
      customAlphabet: '',
      excludeAmbiguous: false,
      excludeChars: '',
      minLowercase: 1,
      minUppercase: 1,
      minDigits: 1,
      minSymbols: 1,
    },
    passphrase: {
      wordCount: 6,
      language: 'fr',
      separator: '-',
      capitalization: 'title',
      includeDigit: false,
      includeSymbol: false,
      symbolSet: PASSPHRASE_DEFAULT_SYMBOLS,
    },
    pronounceable: {
      enabled: false,
      length: 14,
      language: 'fr',
      uppercase: true,
      digits: true,
      digitCount: 1,
      symbols: true,
      symbolCount: 1,
      symbolSet: PRONOUNCEABLE_DEFAULT_SYMBOLS,
      excludeChars: '',
    },
    username: {
      wordCount: 1,
      language: 'fr',
      separator: '',
      capitalize: true,
      digitCount: 4,
    },
  };
}

function sanitizeRandom(raw: unknown, d: RandomPasswordOptions): RandomPasswordOptions {
  const r = isPlainObject(raw) ? raw : {};
  return {
    length: sanitizeInt(r.length, d.length, LENGTH_MIN, LENGTH_MAX),
    lowercase: sanitizeBoolean(r.lowercase, d.lowercase),
    uppercase: sanitizeBoolean(r.uppercase, d.uppercase),
    digits: sanitizeBoolean(r.digits, d.digits),
    symbols: sanitizeBoolean(r.symbols, d.symbols),
    symbolSet: sanitizeString(r.symbolSet, d.symbolSet, 64),
    useCustomAlphabet: sanitizeBoolean(r.useCustomAlphabet, d.useCustomAlphabet),
    customAlphabet: sanitizeString(r.customAlphabet, d.customAlphabet, 256),
    excludeAmbiguous: sanitizeBoolean(r.excludeAmbiguous, d.excludeAmbiguous),
    excludeChars: sanitizeString(r.excludeChars, d.excludeChars, 256),
    minLowercase: sanitizeInt(r.minLowercase, d.minLowercase, 0, LENGTH_MAX),
    minUppercase: sanitizeInt(r.minUppercase, d.minUppercase, 0, LENGTH_MAX),
    minDigits: sanitizeInt(r.minDigits, d.minDigits, 0, LENGTH_MAX),
    minSymbols: sanitizeInt(r.minSymbols, d.minSymbols, 0, LENGTH_MAX),
  };
}

function sanitizePassphrase(raw: unknown, d: PassphraseOptions): PassphraseOptions {
  const r = isPlainObject(raw) ? raw : {};
  return {
    wordCount: sanitizeInt(r.wordCount, d.wordCount, WORD_COUNT_MIN, WORD_COUNT_MAX),
    language: sanitizeEnum(r.language, LANGUAGES, d.language),
    separator: sanitizeString(r.separator, d.separator, SEPARATOR_MAX),
    capitalization: sanitizeEnum(r.capitalization, CAPITALIZATIONS, d.capitalization),
    includeDigit: sanitizeBoolean(r.includeDigit, d.includeDigit),
    includeSymbol: sanitizeBoolean(r.includeSymbol, d.includeSymbol),
    symbolSet: sanitizeString(r.symbolSet, d.symbolSet, 64),
  };
}

function sanitizePronounceable(raw: unknown, d: PronounceableOptions): PronounceableOptions {
  const r = isPlainObject(raw) ? raw : {};
  return {
    enabled: sanitizeBoolean(r.enabled, d.enabled),
    length: sanitizeInt(r.length, d.length, PRONOUNCEABLE_LENGTH_MIN, PRONOUNCEABLE_LENGTH_MAX),
    language: sanitizeEnum(r.language, LANGUAGES, d.language),
    uppercase: sanitizeBoolean(r.uppercase, d.uppercase),
    digits: sanitizeBoolean(r.digits, d.digits),
    digitCount: sanitizeInt(r.digitCount, d.digitCount, 1, 32),
    symbols: sanitizeBoolean(r.symbols, d.symbols),
    symbolCount: sanitizeInt(r.symbolCount, d.symbolCount, 1, 32),
    symbolSet: sanitizeString(r.symbolSet, d.symbolSet, 64),
    excludeChars: sanitizeString(r.excludeChars, d.excludeChars, 256),
  };
}

function sanitizeUsername(raw: unknown, d: UsernameOptions): UsernameOptions {
  const r = isPlainObject(raw) ? raw : {};
  return {
    wordCount: sanitizeInt(r.wordCount, d.wordCount, USERNAME_WORDS_MIN, USERNAME_WORDS_MAX),
    language: sanitizeEnum(r.language, LANGUAGES, d.language),
    separator: sanitizeEnum(r.separator, USERNAME_SEPARATORS, d.separator as '' | '-' | '_' | '.'),
    capitalize: sanitizeBoolean(r.capitalize, d.capitalize),
    digitCount: sanitizeInt(r.digitCount, d.digitCount, 0, USERNAME_DIGITS_MAX),
  };
}

/** Builds a valid Settings object from untrusted input. */
export function sanitizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!isPlainObject(raw) || raw.version !== SETTINGS_SCHEMA_VERSION) {
    // Unknown or future schema: only the theme and language are kept if valid.
    if (!isPlainObject(raw)) return d;
    return {
      ...d,
      theme: sanitizeEnum(raw.theme, THEMES, d.theme),
      locale: sanitizeEnum(raw.locale, LOCALES, d.locale),
    };
  }
  return {
    version: SETTINGS_SCHEMA_VERSION,
    theme: sanitizeEnum(raw.theme, THEMES, d.theme),
    locale: sanitizeEnum(raw.locale, LOCALES, d.locale),
    mode: sanitizeEnum(raw.mode, GENERATOR_MODES, d.mode),
    maskByDefault: sanitizeBoolean(raw.maskByDefault, d.maskByDefault),
    random: sanitizeRandom(raw.random, d.random),
    passphrase: sanitizePassphrase(raw.passphrase, d.passphrase),
    pronounceable: sanitizePronounceable(raw.pronounceable, d.pronounceable),
    username: sanitizeUsername(raw.username, d.username),
  };
}

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage;
  } catch {
    return null; // Storage disabled (privacy settings, sandboxed iframe…).
  }
}

export function loadSettings(storage: Storage | null = getStorage()): Settings {
  if (!storage) return defaultSettings();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null || raw.length > 10_000) return defaultSettings();
    return sanitizeSettings(JSON.parse(raw) as unknown);
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: Settings, storage: Storage | null = getStorage()): boolean {
  if (!storage) return false;
  try {
    // Re-sanitizing builds a fresh object containing only whitelisted fields.
    storage.setItem(STORAGE_KEY, JSON.stringify(sanitizeSettings(settings)));
    return true;
  } catch {
    return false; // Quota exceeded or storage unavailable: preferences are not critical.
  }
}

export function resetSettings(storage: Storage | null = getStorage()): Settings {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Ignore: defaults are returned anyway.
  }
  return defaultSettings();
}
