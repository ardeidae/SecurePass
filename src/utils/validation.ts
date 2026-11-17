/** Pure validation helpers, shared by the core engine and the settings storage. */
import { t } from '../i18n';

/** Splits a string into Unicode code points (not UTF-16 code units). */
export function codePoints(value: string): string[] {
  return Array.from(value);
}

/** Unique code points of a string, NFC-normalized, in order of first appearance. */
export function uniqueCodePoints(value: string): string[] {
  return [...new Set(codePoints(value.normalize('NFC')))];
}

/** True for control characters, whitespace and other invisible characters. */
export function isInvisible(char: string): boolean {
  return /[\p{C}\p{Z}\s]/u.test(char);
}

export function isAsciiPrintable(char: string): boolean {
  return /^[\x21-\x7e]$/.test(char);
}

export function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

export function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return isInteger(value) && value >= min && value <= max;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Returns `value` if it is a string of at most `maxLength` code points, else `fallback`. */
export function sanitizeString(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback;
  if (codePoints(value).length > maxLength) return fallback;
  return value;
}

export function sanitizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function sanitizeInt(value: unknown, fallback: number, min: number, max: number): number {
  return isIntegerInRange(value, min, max) ? value : fallback;
}

export function sanitizeEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

/** Letters and digits of any script (a, é, ß, Ж, ٣…). */
export function isLetterOrDigit(char: string): boolean {
  return /^[\p{L}\p{N}]$/u.test(char);
}

/** Combining marks: drawn alone, they would merge with the neighbouring character. */
export function isCombiningMark(char: string): boolean {
  return /^\p{M}$/u.test(char);
}

export interface CharsetCheck {
  errors: string[];
  warnings: string[];
}

function nonAsciiWarning(chars: readonly string[], label: string): string[] {
  return chars.some((c) => !isInvisible(c) && !isAsciiPrintable(c))
    ? [t('check.nonAscii', { label })]
    : [];
}

/**
 * Validates a user-provided set of special characters. Letters and digits of any
 * script are refused, so that a "special character" is never a letter in disguise
 * (é would otherwise count towards the special characters minimum).
 */
export function checkSymbolSet(
  chars: readonly string[],
  label: string,
  letterHint = '',
): CharsetCheck {
  const errors: string[] = [];
  if (chars.some(isInvisible)) {
    errors.push(t('check.invisible', { label }));
  }
  if (chars.some(isLetterOrDigit)) {
    const found = chars.filter(isLetterOrDigit).slice(0, 5).join(' ');
    errors.push(t('check.lettersDigits', { label, found }) + letterHint);
  }
  if (chars.some(isCombiningMark)) {
    errors.push(t('check.combining', { label }));
  }
  return { errors, warnings: nonAsciiWarning(chars, label) };
}

/** Validates a custom alphabet: any visible character is allowed, letters and digits included. */
export function checkCustomAlphabet(chars: readonly string[], label: string): CharsetCheck {
  const errors: string[] = [];
  if (chars.some(isInvisible)) {
    errors.push(t('check.invisible', { label }));
  }
  if (chars.some(isCombiningMark)) {
    errors.push(t('check.combining', { label }));
  }
  return { errors, warnings: nonAsciiWarning(chars, label) };
}
