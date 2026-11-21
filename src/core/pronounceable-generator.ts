/**
 * Pronounceable password generator (experimental).
 *
 * Structure: S syllables "consonant + vowel" (plus one final consonant when the
 * number of letters is odd), with digits and special characters inserted between
 * syllables or at the end, e.g. `Luma7!vori`.
 *
 * Generation space (all choices are independent and uniform, and every output
 * decodes to a single set of choices, so the count below is exact):
 *   |C|^S · |V|^S                     letters of the syllables
 *   · |K|                             final consonant (odd letter count only)
 *   · (2^S − 1)                       capitalization of each syllable, at least one
 *   · C(S − 1 + k, k)                 positions of the k extra characters
 *   · C(k, d)                         which extras are digits
 *   · |D|^d · |Y|^s                   values of the d digits and s symbols
 *
 * This space is MUCH smaller than a fully random password of the same length:
 * this mode trades security for memorability and must not be presented as
 * equivalent to the random mode.
 */
import {
  cryptoRandomSource,
  randomElement,
  randomInt,
  shuffle,
  type RandomSource,
} from './crypto-random';
import { binomial, log2BigInt } from './entropy';
import type { PronounceableOptions, WordlistLanguage } from '../types/settings';
import {
  fail,
  ok,
  type ConfigAnalysis,
  type GenerationResult,
  type Result,
} from '../types/generator';
import { checkSymbolSet, isIntegerInRange, uniqueCodePoints } from '../utils/validation';
import { t } from '../i18n';

export const PRONOUNCEABLE_LENGTH_MIN = 8;
export const PRONOUNCEABLE_LENGTH_MAX = 64;
/** Minimum number of letters, so that the result keeps a phonetic shape. */
export const PRONOUNCEABLE_MIN_LETTERS = 4;
export const PRONOUNCEABLE_DEFAULT_SYMBOLS = '!@#$%&*?';

export interface PhoneticAlphabet {
  readonly consonants: string;
  readonly vowels: string;
  /** Consonants that sound natural at the end of a word. */
  readonly codas: string;
}

export const PHONETIC_ALPHABETS: Record<WordlistLanguage, PhoneticAlphabet> = {
  fr: { consonants: 'bcdfgjlmnprstvz', vowels: 'aeiou', codas: 'lmnrst' },
  en: { consonants: 'bcdfghjklmnprstvwz', vowels: 'aeiouy', codas: 'kmnprst' },
};

const DIGITS = '0123456789';

interface PronounceableSpace {
  readonly consonants: readonly string[];
  readonly vowels: readonly string[];
  readonly codas: readonly string[];
  readonly digits: readonly string[];
  readonly symbols: readonly string[];
  readonly syllables: number;
  readonly hasCoda: boolean;
  readonly digitCount: number;
  readonly symbolCount: number;
  readonly count: bigint;
  readonly warnings: readonly string[];
}

export function resolvePronounceable(options: PronounceableOptions): Result<PronounceableSpace> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { length } = options;

  if (!isIntegerInRange(length, PRONOUNCEABLE_LENGTH_MIN, PRONOUNCEABLE_LENGTH_MAX)) {
    errors.push(
      t('check.lengthRange', { min: PRONOUNCEABLE_LENGTH_MIN, max: PRONOUNCEABLE_LENGTH_MAX }),
    );
  }
  const digitCount = options.digits ? options.digitCount : 0;
  const symbolCount = options.symbols ? options.symbolCount : 0;
  if (options.digits && !isIntegerInRange(options.digitCount, 1, PRONOUNCEABLE_LENGTH_MAX)) {
    errors.push(t('pronounceable.digitCountInvalid'));
  }
  if (options.symbols && !isIntegerInRange(options.symbolCount, 1, PRONOUNCEABLE_LENGTH_MAX)) {
    errors.push(t('pronounceable.symbolCountInvalid'));
  }

  const excluded = new Set(uniqueCodePoints(options.excludeChars.toLowerCase()));
  const keep = (chars: string): string[] => [...chars].filter((c) => !excluded.has(c));
  const alphabet = PHONETIC_ALPHABETS[options.language];
  const consonants = keep(alphabet.consonants);
  const vowels = keep(alphabet.vowels);
  const codasKept = keep(alphabet.codas);
  const codas = codasKept.length > 0 ? codasKept : consonants;
  const digits = keep(DIGITS);

  const rawSymbols = uniqueCodePoints(options.symbolSet);
  const symbolsExcluded = new Set(uniqueCodePoints(options.excludeChars));
  const symbols = rawSymbols.filter((c) => !symbolsExcluded.has(c));

  if (consonants.length === 0) errors.push(t('pronounceable.noConsonant'));
  if (vowels.length === 0) errors.push(t('pronounceable.noVowel'));
  if (options.digits && digits.length === 0) errors.push(t('pronounceable.noDigit'));
  if (options.symbols) {
    const check = checkSymbolSet(rawSymbols, t('category.symbols'));
    errors.push(...check.errors);
    warnings.push(...check.warnings);
    if (symbols.length === 0) errors.push(t('pronounceable.noSymbol'));
  }

  const letters = length - digitCount - symbolCount;
  if (errors.length === 0 && letters < PRONOUNCEABLE_MIN_LETTERS) {
    errors.push(t('pronounceable.tooManyExtras', { min: PRONOUNCEABLE_MIN_LETTERS }));
  }
  if (errors.length > 0) return fail(errors);

  const syllables = Math.floor(letters / 2);
  const hasCoda = letters % 2 === 1;
  const extras = digitCount + symbolCount;

  let count = (BigInt(consonants.length) * BigInt(vowels.length)) ** BigInt(syllables);
  if (hasCoda) count *= BigInt(codas.length);
  if (options.uppercase) count *= 2n ** BigInt(syllables) - 1n;
  count *= binomial(syllables - 1 + extras, extras);
  count *= binomial(extras, digitCount);
  count *= BigInt(digits.length) ** BigInt(digitCount);
  count *= BigInt(symbols.length) ** BigInt(symbolCount);

  return ok({
    consonants,
    vowels,
    codas,
    digits,
    symbols,
    syllables,
    hasCoda,
    digitCount,
    symbolCount,
    count,
    warnings,
  });
}

export function analyzePronounceableConfig(options: PronounceableOptions): Result<ConfigAnalysis> {
  const space = resolvePronounceable(options);
  if (!space.ok) return space;
  return ok({ entropyBits: log2BigInt(space.value.count), warnings: space.value.warnings });
}

export function generatePronounceable(
  options: PronounceableOptions,
  source: RandomSource = cryptoRandomSource,
): Result<GenerationResult> {
  const resolved = resolvePronounceable(options);
  if (!resolved.ok) return resolved;
  const space = resolved.value;
  const { syllables } = space;

  // Capitalization: uniform among the 2^S − 1 non-empty subsets (rejection of the empty one).
  const upper = new Array<boolean>(syllables).fill(false);
  if (options.uppercase) {
    do {
      for (let i = 0; i < syllables; i++) upper[i] = randomInt(2, source) === 1;
    } while (!upper.includes(true));
  }

  const parts: string[] = [];
  for (let i = 0; i < syllables; i++) {
    const consonant = randomElement(space.consonants, source);
    let syllable =
      (upper[i] ? consonant.toUpperCase() : consonant) + randomElement(space.vowels, source);
    if (space.hasCoda && i === syllables - 1) syllable += randomElement(space.codas, source);
    parts.push(syllable);
  }

  // Extras: uniform choice of digit/symbol labels, then uniform positions.
  const extraLabels: ('digit' | 'symbol')[] = [
    ...new Array<'digit'>(space.digitCount).fill('digit'),
    ...new Array<'symbol'>(space.symbolCount).fill('symbol'),
  ];
  shuffle(extraLabels, source);
  const extras = extraLabels.map((label) =>
    randomElement(label === 'digit' ? space.digits : space.symbols, source),
  );

  // Sequence after the first syllable: S − 1 syllable slots and k extras, uniformly arranged.
  const order: boolean[] = [
    ...new Array<boolean>(syllables - 1).fill(false),
    ...new Array<boolean>(extras.length).fill(true),
  ];
  shuffle(order, source);

  let syllableIndex = 1;
  let extraIndex = 0;
  let value = parts[0] ?? '';
  for (const isExtra of order) {
    value += isExtra ? (extras[extraIndex++] ?? '') : (parts[syllableIndex++] ?? '');
  }

  return ok({ value, entropyBits: log2BigInt(space.count), warnings: space.warnings });
}
