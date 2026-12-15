import type { Locale } from '../i18n';
import type { GeneratorMode } from './generator';

export type ThemePreference = 'light' | 'dark' | 'auto';
export type WordlistLanguage = 'fr' | 'en';
/**
 * - `lower`: every word in lowercase
 * - `title`: first letter of every word in uppercase
 * - `upper`: every word in uppercase
 * - `random`: each word is independently lowercase or title case (+1 bit per word)
 */
export type Capitalization = 'lower' | 'title' | 'upper' | 'random';

export interface RandomPasswordOptions {
  length: number;
  lowercase: boolean;
  uppercase: boolean;
  digits: boolean;
  symbols: boolean;
  /** Allowed special characters. */
  symbolSet: string;
  useCustomAlphabet: boolean;
  /** Extra characters added to the pool. */
  customAlphabet: string;
  excludeAmbiguous: boolean;
  /** Characters removed from every category. */
  excludeChars: string;
  minLowercase: number;
  minUppercase: number;
  minDigits: number;
  minSymbols: number;
}

export interface PassphraseOptions {
  wordCount: number;
  language: WordlistLanguage;
  separator: string;
  capitalization: Capitalization;
  includeDigit: boolean;
  includeSymbol: boolean;
  symbolSet: string;
}

export interface PronounceableOptions {
  /** "Pronounceable" box of the random tab: generates syllables instead of random characters. */
  enabled: boolean;
  length: number;
  language: WordlistLanguage;
  uppercase: boolean;
  digits: boolean;
  digitCount: number;
  symbols: boolean;
  symbolCount: number;
  symbolSet: string;
  /** Letters (case-insensitive), digits or symbols to exclude. */
  excludeChars: string;
}

export interface UsernameOptions {
  wordCount: number;
  language: WordlistLanguage;
  /** One of '', '-', '_', '.'. */
  separator: string;
  capitalize: boolean;
  /** Digits appended at the end. */
  digitCount: number;
}

/**
 * Version 1 of the schema. New sections (such as `username`) are added in a
 * backward-compatible way: missing sections fall back to their defaults.
 */
export const SETTINGS_SCHEMA_VERSION = 1;

export interface Settings {
  version: typeof SETTINGS_SCHEMA_VERSION;
  theme: ThemePreference;
  /** Interface language. */
  locale: Locale;
  mode: GeneratorMode;
  /** Whether the generated value is masked when the application starts. */
  maskByDefault: boolean;
  random: RandomPasswordOptions;
  passphrase: PassphraseOptions;
  pronounceable: PronounceableOptions;
  username: UsernameOptions;
}
