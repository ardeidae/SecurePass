/**
 * Random password generator with exact constraint handling.
 *
 * Algorithm (exactly uniform over every password satisfying the constraints):
 *
 * The pool is split into disjoint categories C_1..C_m of sizes s_i with minimums
 * m_i. Let f_i(n) be the number of strings of length n over C_1..C_i satisfying
 * the first i minimums:
 *
 *   f_0(0) = 1, f_0(n > 0) = 0
 *   f_i(n) = Σ_{k = m_i..n} C(n, k) · s_i^k · f_{i-1}(n - k)
 *
 * N = f_m(L) is the exact size of the valid space, so the entropy is log2(N).
 *
 * Sampling:
 *  1. Walking from C_m down to C_1, choose the count k_i of characters from C_i with
 *     probability C(n, k) · s_i^k · f_{i-1}(n - k) / f_i(n) (exact bigint
 *     rejection sampling). This picks the count vector k with probability
 *     (L! / Π k_i!) · Π s_i^k_i / N.
 *  2. Shuffle the multiset of category labels with Fisher–Yates: every distinct
 *     arrangement has probability Π k_i! / L!.
 *  3. Draw each character uniformly in its category: probability Π s_i^-k_i.
 *
 * The product is 1 / N for every valid password: no bias, and no password that
 * violates the constraints can ever be produced.
 */
import {
  cryptoRandomSource,
  randomBigInt,
  randomElement,
  shuffle,
  type RandomSource,
} from './crypto-random';
import { binomial, log2BigInt } from './entropy';
import { t } from '../i18n';
import type { RandomPasswordOptions } from '../types/settings';
import {
  fail,
  ok,
  type ConfigAnalysis,
  type GenerationResult,
  type Result,
} from '../types/generator';
import {
  checkCustomAlphabet,
  checkSymbolSet,
  isIntegerInRange,
  uniqueCodePoints,
} from '../utils/validation';

export const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
export const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const DIGITS = '0123456789';
export const DEFAULT_SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?';
/** Ambiguous characters: 0/O, 1/l/I, 5/S, 8/B. */
export const AMBIGUOUS_CHARS = '0O1lI5S8B';

export const LENGTH_MIN = 8;
export const LENGTH_MAX = 128;
export const SYMBOL_SET_MAX = 64;
export const CUSTOM_ALPHABET_MAX = 256;
export const EXCLUDE_MAX = 256;

export type CategoryId = 'lowercase' | 'uppercase' | 'digits' | 'symbols' | 'custom';

/** Category name in the current language. */
export function categoryLabel(id: CategoryId): string {
  return t(`category.${id}`);
}

export interface CharCategory {
  readonly id: CategoryId;
  readonly chars: readonly string[];
  readonly min: number;
}

/** Number of strings of length `length` meeting every category minimum. */
export function countConstrained(categories: readonly CharCategory[], length: number): bigint {
  const tables = buildTables(categories, length);
  return (tables[tables.length - 1] as bigint[])[length] as bigint;
}

/** tables[i][n] = f_i(n) as defined in the module documentation. */
function buildTables(categories: readonly CharCategory[], length: number): bigint[][] {
  const first = new Array<bigint>(length + 1).fill(0n);
  first[0] = 1n;
  const tables: bigint[][] = [first];
  for (const category of categories) {
    const prev = tables[tables.length - 1] as bigint[];
    const size = BigInt(category.chars.length);
    const next = new Array<bigint>(length + 1).fill(0n);
    for (let n = 0; n <= length; n++) {
      let total = 0n;
      for (let k = category.min; k <= n; k++) {
        total += binomial(n, k) * size ** BigInt(k) * (prev[n - k] as bigint);
      }
      next[n] = total;
    }
    tables.push(next);
  }
  return tables;
}

/**
 * Draws a string uniformly among all strings of length `length` meeting the
 * category minimums. Categories must be disjoint and the space non-empty.
 */
export function sampleConstrained(
  categories: readonly CharCategory[],
  length: number,
  source: RandomSource = cryptoRandomSource,
): string {
  const tables = buildTables(categories, length);
  const total = (tables[tables.length - 1] as bigint[])[length] as bigint;
  if (total === 0n) throw new RangeError('sampleConstrained: empty generation space');

  // Step 1: choose the number of characters of each category.
  const counts = new Array<number>(categories.length).fill(0);
  let remaining = length;
  for (let i = categories.length - 1; i >= 0; i--) {
    const category = categories[i] as CharCategory;
    const prev = tables[i] as bigint[];
    const size = BigInt(category.chars.length);
    let r = randomBigInt((tables[i + 1] as bigint[])[remaining] as bigint, source);
    let chosen = -1;
    for (let k = category.min; k <= remaining; k++) {
      const weight = binomial(remaining, k) * size ** BigInt(k) * (prev[remaining - k] as bigint);
      if (r < weight) {
        chosen = k;
        break;
      }
      r -= weight;
    }
    if (chosen < 0) throw new Error('sampleConstrained: inconsistent state');
    counts[i] = chosen;
    remaining -= chosen;
  }
  if (remaining !== 0) throw new Error('sampleConstrained: inconsistent state');

  // Step 2: uniform arrangement of the category labels.
  const labels: number[] = [];
  counts.forEach((count, index) => {
    for (let c = 0; c < count; c++) labels.push(index);
  });
  shuffle(labels, source);

  // Step 3: uniform character within each category.
  return labels
    .map((index) => randomElement((categories[index] as CharCategory).chars, source))
    .join('');
}

interface ResolvedConfig {
  readonly categories: readonly CharCategory[];
  readonly warnings: readonly string[];
}

/** Validates the options and builds disjoint categories. */
export function resolveRandomConfig(options: RandomPasswordOptions): Result<ResolvedConfig> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { length } = options;

  if (!isIntegerInRange(length, LENGTH_MIN, LENGTH_MAX)) {
    errors.push(t('check.lengthRange', { min: LENGTH_MIN, max: LENGTH_MAX }));
  }

  const mins: Record<Exclude<CategoryId, 'custom'>, number> = {
    lowercase: options.minLowercase,
    uppercase: options.minUppercase,
    digits: options.minDigits,
    symbols: options.minSymbols,
  };
  const enabled: Record<CategoryId, boolean> = {
    lowercase: options.lowercase,
    uppercase: options.uppercase,
    digits: options.digits,
    symbols: options.symbols,
    custom: options.useCustomAlphabet,
  };

  for (const [id, min] of Object.entries(mins) as [Exclude<CategoryId, 'custom'>, number][]) {
    if (!isIntegerInRange(min, 0, LENGTH_MAX)) {
      errors.push(t('random.minInvalid', { label: categoryLabel(id) }));
    } else if (min > 0 && !enabled[id]) {
      errors.push(t('random.minDisabled', { label: categoryLabel(id), min }));
    }
  }

  const excluded = new Set<string>(uniqueCodePoints(options.excludeChars));
  if (options.excludeAmbiguous) for (const c of AMBIGUOUS_CHARS) excluded.add(c);
  const keep = (chars: readonly string[]): string[] => chars.filter((c) => !excluded.has(c));

  if (uniqueCodePoints(options.excludeChars).length > EXCLUDE_MAX) {
    errors.push(t('random.tooManyExcluded'));
  }

  const symbolChars = uniqueCodePoints(options.symbolSet);
  if (options.symbols) {
    if (symbolChars.length > SYMBOL_SET_MAX) {
      errors.push(t('check.maxChars', { label: categoryLabel('symbols'), max: SYMBOL_SET_MAX }));
    }
    const check = checkSymbolSet(symbolChars, categoryLabel('symbols'), t('random.useCustomHint'));
    errors.push(...check.errors);
    warnings.push(...check.warnings);
  }

  const categories: CharCategory[] = [];
  const pushCategory = (id: Exclude<CategoryId, 'custom'>, chars: readonly string[]): void => {
    if (!enabled[id]) return;
    const kept = keep(chars);
    if (kept.length === 0) {
      errors.push(t('random.categoryEmpty', { label: categoryLabel(id) }));
      return;
    }
    categories.push({ id, chars: kept, min: mins[id] });
  };
  pushCategory('lowercase', [...LOWERCASE]);
  pushCategory('uppercase', [...UPPERCASE]);
  pushCategory('digits', [...DIGITS]);
  pushCategory('symbols', symbolChars);

  // An empty custom alphabet adds nothing: it is ignored, like an unchecked box.
  const customRaw = options.useCustomAlphabet ? uniqueCodePoints(options.customAlphabet) : [];
  if (customRaw.length > 0) {
    const raw = customRaw;
    if (raw.length > CUSTOM_ALPHABET_MAX) {
      errors.push(
        t('check.maxChars', { label: categoryLabel('custom'), max: CUSTOM_ALPHABET_MAX }),
      );
    } else {
      // Letters and digits (accented included) are allowed in a custom alphabet.
      const check = checkCustomAlphabet(raw, categoryLabel('custom'));
      errors.push(...check.errors);
      warnings.push(...check.warnings);
      // Keep categories disjoint: characters already present elsewhere are ignored.
      const used = new Set(categories.flatMap((c) => c.chars));
      const extra = keep(raw).filter((c) => !used.has(c));
      if (extra.length === 0) {
        warnings.push(t('random.customUseless'));
      } else {
        categories.push({ id: 'custom', chars: extra, min: 0 });
      }
    }
  }

  if (categories.length === 0 && errors.length === 0) {
    const emptyCustom = options.useCustomAlphabet && customRaw.length === 0;
    errors.push(t(emptyCustom ? 'random.customEmpty' : 'random.noCategory'));
  }

  const totalMin = Object.entries(mins).reduce(
    (sum, [id, min]) => sum + (enabled[id as CategoryId] && Number.isInteger(min) ? min : 0),
    0,
  );
  if (errors.length === 0 && totalMin > length) {
    errors.push(t('random.minSumTooLarge', { total: totalMin, length }));
  }

  if (errors.length > 0) return fail(errors);
  return ok({ categories, warnings });
}

export interface PoolSummary {
  /** Every character that can be drawn, by category, after exclusions and deduplication. */
  readonly categories: readonly CharCategory[];
  readonly size: number;
}

/** Describes the character pool actually used, for display. */
export function describeRandomPool(options: RandomPasswordOptions): Result<PoolSummary> {
  const resolved = resolveRandomConfig(options);
  if (!resolved.ok) return resolved;
  const { categories } = resolved.value;
  return ok({ categories, size: categories.reduce((sum, c) => sum + c.chars.length, 0) });
}

/** Validates the options and computes the exact entropy, without generating. */
export function analyzeRandomConfig(options: RandomPasswordOptions): Result<ConfigAnalysis> {
  const resolved = resolveRandomConfig(options);
  if (!resolved.ok) return resolved;
  const count = countConstrained(resolved.value.categories, options.length);
  if (count === 0n) return fail([t('random.unsatisfiable')]);
  return ok({ entropyBits: log2BigInt(count), warnings: resolved.value.warnings });
}

/** Generates a random password meeting every constraint, or explains why it cannot. */
export function generateRandomPassword(
  options: RandomPasswordOptions,
  source: RandomSource = cryptoRandomSource,
): Result<GenerationResult> {
  const resolved = resolveRandomConfig(options);
  if (!resolved.ok) return resolved;
  const { categories, warnings } = resolved.value;
  const count = countConstrained(categories, options.length);
  if (count === 0n) return fail([t('random.unsatisfiable')]);
  const value = sampleConstrained(categories, options.length, source);
  return ok({ value, entropyBits: log2BigInt(count), warnings });
}
