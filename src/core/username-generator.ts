/**
 * Username generator: random dictionary words, optionally capitalized and
 * separated, followed by optional digits (e.g. `Lanterne4821`).
 *
 * A username is not a secret: the entropy only measures how many different values
 * can be produced (how unlikely the name is to be guessed or already taken), not
 * a strength.
 */
import { cryptoRandomSource, randomElement, type RandomSource } from './crypto-random';
import { log2BigInt } from './entropy';
import { validateWordlist } from './passphrase-generator';
import type { UsernameOptions } from '../types/settings';
import {
  fail,
  ok,
  type ConfigAnalysis,
  type GenerationResult,
  type Result,
} from '../types/generator';
import { isIntegerInRange } from '../utils/validation';
import { t } from '../i18n';

export const USERNAME_WORDS_MIN = 1;
export const USERNAME_WORDS_MAX = 4;
export const USERNAME_DIGITS_MAX = 8;
/** Separators accepted by most services in a username. */
export const USERNAME_SEPARATORS = ['', '-', '_', '.'] as const;

const DIGITS = [...'0123456789'];

function resolveUsername(
  options: UsernameOptions,
  words: readonly string[],
): Result<ConfigAnalysis> {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!isIntegerInRange(options.wordCount, USERNAME_WORDS_MIN, USERNAME_WORDS_MAX)) {
    errors.push(t('username.wordCountRange', { min: USERNAME_WORDS_MIN, max: USERNAME_WORDS_MAX }));
  }
  if (!isIntegerInRange(options.digitCount, 0, USERNAME_DIGITS_MAX)) {
    errors.push(t('username.digitCountRange', { max: USERNAME_DIGITS_MAX }));
  }
  if (!(USERNAME_SEPARATORS as readonly string[]).includes(options.separator)) {
    errors.push(t('username.separatorInvalid'));
  }
  errors.push(...validateWordlist(words));
  if (errors.length > 0) return fail(errors);

  // Words are lowercase ASCII and digits come last: every choice is recoverable from
  // the output (except the case below), so the count is exact.
  const space =
    BigInt(words.length) ** BigInt(options.wordCount) * 10n ** BigInt(options.digitCount);
  if (options.wordCount > 1 && options.separator === '' && !options.capitalize) {
    warnings.push(t('username.ambiguous'));
  }
  return ok({ entropyBits: log2BigInt(space), warnings });
}

export function analyzeUsernameConfig(
  options: UsernameOptions,
  words: readonly string[],
): Result<ConfigAnalysis> {
  return resolveUsername(options, words);
}

export function generateUsername(
  options: UsernameOptions,
  words: readonly string[],
  source: RandomSource = cryptoRandomSource,
): Result<GenerationResult> {
  const resolved = resolveUsername(options, words);
  if (!resolved.ok) return resolved;
  const parts: string[] = [];
  for (let i = 0; i < options.wordCount; i++) {
    const word = randomElement(words, source);
    parts.push(options.capitalize ? word.charAt(0).toUpperCase() + word.slice(1) : word);
  }
  let digits = '';
  for (let i = 0; i < options.digitCount; i++) digits += randomElement(DIGITS, source);
  return ok({ value: parts.join(options.separator) + digits, ...resolved.value });
}
