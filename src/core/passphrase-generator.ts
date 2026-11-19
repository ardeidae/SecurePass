/**
 * Passphrase generator (Diceware-style).
 *
 * Each word is drawn independently and uniformly from the word list, so the
 * entropy of the words is W · log2(N), with N the real size of the list. Optional
 * additions are counted exactly:
 *  - random capitalization: each word is lowercase or title case → +1 bit/word;
 *  - a digit appended to a uniformly chosen word → + log2(10 · W);
 *  - a special character appended to a uniformly chosen word → + log2(S · W).
 *
 * With a non-letter separator, these choices are all recoverable from the output,
 * so the outputs are distinct and the formula is exact. Without separator and with
 * lowercase words, two different word sequences may produce the same string; the
 * value is then an upper bound (a warning is returned).
 */
import { cryptoRandomSource, randomElement, randomInt, type RandomSource } from './crypto-random';
import { log2BigInt } from './entropy';
import type { Capitalization, PassphraseOptions } from '../types/settings';
import {
  fail,
  ok,
  type ConfigAnalysis,
  type GenerationResult,
  type Result,
} from '../types/generator';
import {
  checkSymbolSet,
  codePoints,
  isIntegerInRange,
  uniqueCodePoints,
} from '../utils/validation';
import { t } from '../i18n';

export const WORD_COUNT_MIN = 3;
export const WORD_COUNT_MAX = 15;
export const SEPARATOR_MAX = 3;
export const PASSPHRASE_DEFAULT_SYMBOLS = '!@#$%&*?';
const DIGITS = '0123456789';

/** Checks that a word list is suitable: non-empty, unique, lowercase ASCII words. */
export function validateWordlist(words: readonly string[]): string[] {
  const errors: string[] = [];
  if (words.length < 2) errors.push(t('check.wordlistSmall'));
  if (new Set(words).size !== words.length) errors.push(t('check.wordlistDuplicates'));
  if (words.some((w) => !/^[a-z]+$/.test(w))) {
    errors.push(t('check.wordlistAscii'));
  }
  return errors;
}

interface ResolvedPassphrase {
  readonly symbols: readonly string[];
  readonly entropyBits: number;
  readonly warnings: readonly string[];
}

function resolvePassphrase(
  options: PassphraseOptions,
  words: readonly string[],
): Result<ResolvedPassphrase> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { wordCount, separator } = options;

  if (!isIntegerInRange(wordCount, WORD_COUNT_MIN, WORD_COUNT_MAX)) {
    errors.push(t('check.wordCountRange', { min: WORD_COUNT_MIN, max: WORD_COUNT_MAX }));
  }
  errors.push(...validateWordlist(words));

  const sepChars = codePoints(separator);
  if (sepChars.length > SEPARATOR_MAX) {
    errors.push(t('passphrase.separatorTooLong', { max: SEPARATOR_MAX }));
  }
  if (sepChars.some((c) => /[\p{L}\p{N}]/u.test(c))) {
    errors.push(t('passphrase.separatorLetters'));
  }
  if (sepChars.some((c) => c !== ' ' && /[\p{C}\p{Z}\s]/u.test(c))) {
    errors.push(t('passphrase.separatorInvisible'));
  }

  const symbols = uniqueCodePoints(options.symbolSet);
  if (options.includeSymbol) {
    const label = t('category.symbols');
    if (symbols.length === 0) errors.push(t('check.emptyList', { label }));
    const check = checkSymbolSet(symbols, label);
    errors.push(...check.errors);
    warnings.push(...check.warnings);
  }

  if (errors.length > 0) return fail(errors);

  let space = BigInt(words.length) ** BigInt(wordCount);
  if (options.capitalization === 'random') space *= 2n ** BigInt(wordCount);
  if (options.includeDigit) space *= BigInt(DIGITS.length * wordCount);
  if (options.includeSymbol) space *= BigInt(symbols.length * wordCount);

  if (separator === '' && options.capitalization === 'lower') {
    warnings.push(t('passphrase.ambiguous'));
  }
  return ok({ symbols, entropyBits: log2BigInt(space), warnings });
}

function capitalize(word: string, mode: Capitalization, source: RandomSource): string {
  const title = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1);
  switch (mode) {
    case 'lower':
      return word;
    case 'upper':
      return word.toUpperCase();
    case 'title':
      return title(word);
    case 'random':
      return randomInt(2, source) === 1 ? title(word) : word;
  }
}

export function analyzePassphraseConfig(
  options: PassphraseOptions,
  words: readonly string[],
): Result<ConfigAnalysis> {
  const resolved = resolvePassphrase(options, words);
  if (!resolved.ok) return resolved;
  return ok({ entropyBits: resolved.value.entropyBits, warnings: resolved.value.warnings });
}

export function generatePassphrase(
  options: PassphraseOptions,
  words: readonly string[],
  source: RandomSource = cryptoRandomSource,
): Result<GenerationResult> {
  const resolved = resolvePassphrase(options, words);
  if (!resolved.ok) return resolved;
  const { symbols, entropyBits, warnings } = resolved.value;

  const parts: string[] = [];
  for (let i = 0; i < options.wordCount; i++) {
    parts.push(capitalize(randomElement(words, source), options.capitalization, source));
  }
  if (options.includeDigit) {
    const index = randomInt(parts.length, source);
    parts[index] = `${parts[index] ?? ''}${randomElement([...DIGITS], source)}`;
  }
  if (options.includeSymbol) {
    const index = randomInt(parts.length, source);
    parts[index] = `${parts[index] ?? ''}${randomElement(symbols, source)}`;
  }
  return ok({ value: parts.join(options.separator), entropyBits, warnings });
}
