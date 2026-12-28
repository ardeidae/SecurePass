import { describe, expect, it, vi } from 'vitest';
import {
  AMBIGUOUS_CHARS,
  DEFAULT_SYMBOLS,
  DIGITS,
  LOWERCASE,
  UPPERCASE,
  analyzeRandomConfig,
  countConstrained,
  describeRandomPool,
  generateRandomPassword,
  sampleConstrained,
  type CharCategory,
} from '../../src/core/password-generator';
import { randomInt } from '../../src/core/crypto-random';
import { binomial, log2BigInt } from '../../src/core/entropy';
import { t } from '../../src/i18n';
import type { RandomPasswordOptions } from '../../src/types/settings';
import { chiSquareCritical, chiSquareUniform, tally } from './helpers/stats';

const base: RandomPasswordOptions = {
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
};

function opts(overrides: Partial<RandomPasswordOptions>): RandomPasswordOptions {
  return { ...base, ...overrides };
}

const none = {
  lowercase: false,
  uppercase: false,
  digits: false,
  symbols: false,
  minLowercase: 0,
  minUppercase: 0,
  minDigits: 0,
  minSymbols: 0,
};

function generate(options: RandomPasswordOptions): string {
  const result = generateRandomPassword(options);
  if (!result.ok) throw new Error(result.errors.join(' | '));
  return result.value.value;
}

function errorsOf(options: RandomPasswordOptions): readonly string[] {
  const result = generateRandomPassword(options);
  return result.ok ? [] : result.errors;
}

const count = (value: string, set: string): number =>
  [...value].filter((c) => set.includes(c)).length;

describe('generateRandomPassword — categories', () => {
  const cases: [keyof RandomPasswordOptions, string][] = [
    ['lowercase', LOWERCASE],
    ['uppercase', UPPERCASE],
    ['digits', DIGITS],
    ['symbols', DEFAULT_SYMBOLS],
  ];
  for (const [category, chars] of cases) {
    it(`uses only ${category} when it is the only category`, () => {
      for (let i = 0; i < 50; i++) {
        const value = generate(opts({ ...none, [category]: true }));
        expect(value).toHaveLength(20);
        for (const c of value) expect(chars).toContain(c);
      }
    });
  }

  it('uses every enabled category with the default configuration', () => {
    for (let i = 0; i < 100; i++) {
      const value = generate(base);
      expect(count(value, LOWERCASE)).toBeGreaterThanOrEqual(1);
      expect(count(value, UPPERCASE)).toBeGreaterThanOrEqual(1);
      expect(count(value, DIGITS)).toBeGreaterThanOrEqual(1);
      expect(count(value, DEFAULT_SYMBOLS)).toBeGreaterThanOrEqual(1);
    }
  });

  it('never calls Math.random', () => {
    const spy = vi.spyOn(Math, 'random');
    for (let i = 0; i < 20; i++) generate(base);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('generateRandomPassword — length', () => {
  it('respects every length from 8 to 128', () => {
    for (let length = 8; length <= 128; length++) {
      expect([...generate(opts({ length }))]).toHaveLength(length);
    }
  });

  it('refuses lengths outside [8, 128] or non-integers', () => {
    for (const length of [0, 7, 129, 8.5, Number.NaN]) {
      expect(errorsOf(opts({ length })).length).toBeGreaterThan(0);
    }
  });
});

describe('generateRandomPassword — minimums', () => {
  it('respects every minimum', () => {
    const options = opts({
      length: 16,
      minLowercase: 3,
      minUppercase: 4,
      minDigits: 5,
      minSymbols: 2,
    });
    for (let i = 0; i < 300; i++) {
      const value = generate(options);
      expect(count(value, LOWERCASE)).toBeGreaterThanOrEqual(3);
      expect(count(value, UPPERCASE)).toBeGreaterThanOrEqual(4);
      expect(count(value, DIGITS)).toBeGreaterThanOrEqual(5);
      expect(count(value, DEFAULT_SYMBOLS)).toBeGreaterThanOrEqual(2);
    }
  });

  it('handles minimums that exactly fill the length', () => {
    const options = opts({
      length: 8,
      minLowercase: 2,
      minUppercase: 2,
      minDigits: 2,
      minSymbols: 2,
    });
    for (let i = 0; i < 100; i++) {
      const value = generate(options);
      expect(count(value, LOWERCASE)).toBe(2);
      expect(count(value, UPPERCASE)).toBe(2);
      expect(count(value, DIGITS)).toBe(2);
      expect(count(value, DEFAULT_SYMBOLS)).toBe(2);
    }
  });

  it('handles a large minimum on a single category', () => {
    const value = generate(
      opts({ length: 128, minDigits: 120, minLowercase: 2, minUppercase: 2, minSymbols: 4 }),
    );
    expect(count(value, DIGITS)).toBeGreaterThanOrEqual(120);
  });

  it('places the required characters at random positions', () => {
    // With 1 digit in 8 lowercase+digit chars, the digit position must be uniform-ish,
    // not always at the start or the end.
    const options = opts({
      ...none,
      length: 8,
      lowercase: true,
      digits: true,
      minDigits: 7,
    });
    const positions = tally(
      Array.from({ length: 8000 }, () =>
        [...generate(options)].findIndex((c) => !DIGITS.includes(c)),
      ),
    );
    // Either no letter (-1) or a letter at any of the 8 positions.
    for (let p = 0; p < 8; p++) expect(positions.get(p) ?? 0).toBeGreaterThan(0);
  });
});

describe('generateRandomPassword — exclusions and custom sets', () => {
  it('excludes ambiguous characters', () => {
    const options = opts({ excludeAmbiguous: true, length: 128 });
    for (let i = 0; i < 100; i++) {
      for (const c of generate(options)) expect(AMBIGUOUS_CHARS).not.toContain(c);
    }
  });

  it('excludes custom characters', () => {
    const options = opts({ excludeChars: 'aeiouAEIOU!@#', length: 128 });
    for (let i = 0; i < 50; i++) {
      for (const c of generate(options)) expect('aeiouAEIOU!@#').not.toContain(c);
    }
  });

  it('uses a custom symbol set', () => {
    const options = opts({ ...none, symbols: true, symbolSet: '#+', minSymbols: 1 });
    for (const c of generate(options)) expect('#+').toContain(c);
  });

  it('uses a custom alphabet alone', () => {
    const options = opts({ ...none, useCustomAlphabet: true, customAlphabet: 'xyz€' });
    const result = generateRandomPassword(options);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const c of result.value.value) expect('xyz€').toContain(c);
    expect(result.value.warnings.some((w) => w.includes('non ASCII'))).toBe(true);
    expect(result.value.entropyBits).toBeCloseTo(20 * Math.log2(4), 10);
  });

  it('adds the custom alphabet to the pool without duplicating characters', () => {
    const analysis = analyzeRandomConfig(
      opts({ ...none, lowercase: true, useCustomAlphabet: true, customAlphabet: 'abc§§' }),
    );
    expect(analysis.ok).toBe(true);
    if (analysis.ok) expect(analysis.value.entropyBits).toBeCloseTo(20 * Math.log2(27), 10);
  });

  it('counts emoji and other astral characters as single characters', () => {
    const value = generate(opts({ ...none, useCustomAlphabet: true, customAlphabet: '🔑🔒' }));
    expect([...value]).toHaveLength(20);
  });
});

describe('generateRandomPassword — impossible configurations', () => {
  it('refuses a sum of minimums greater than the length', () => {
    const errors = errorsOf(opts({ length: 8, minDigits: 5, minSymbols: 4 }));
    expect(errors.join()).toMatch(/somme des minimums/);
  });

  it('refuses a minimum on a disabled category', () => {
    expect(errorsOf(opts({ digits: false, minDigits: 2 })).join()).toMatch(/désactivée/);
  });

  it('refuses when no category is selected', () => {
    expect(errorsOf(opts(none)).join()).toMatch(/au moins une catégorie/);
  });

  it('refuses an enabled category emptied by exclusions', () => {
    expect(errorsOf(opts({ excludeChars: DIGITS })).join()).toMatch(/Chiffres/);
  });

  it('refuses an empty symbol set', () => {
    expect(errorsOf(opts({ symbolSet: '' })).length).toBeGreaterThan(0);
  });

  it('refuses letters, digits or whitespace in the symbol set', () => {
    expect(errorsOf(opts({ symbolSet: '!a' })).length).toBeGreaterThan(0);
    expect(errorsOf(opts({ symbolSet: '!1' })).length).toBeGreaterThan(0);
    expect(errorsOf(opts({ symbolSet: '! ' })).length).toBeGreaterThan(0);
    expect(errorsOf(opts({ symbolSet: '!\u200b' })).length).toBeGreaterThan(0);
  });

  it('ignores an empty custom alphabet when enabled', () => {
    const withEmpty = opts({ useCustomAlphabet: true, customAlphabet: '' });
    expect(errorsOf(withEmpty)).toEqual([]);
    // The character set in use stays the one of the checked categories.
    expect(describeRandomPool(withEmpty)).toEqual(describeRandomPool(opts({})));
    expect(analyzeRandomConfig(withEmpty)).toEqual(analyzeRandomConfig(opts({})));
  });

  it('explains an empty custom alphabet when it is the only source of characters', () => {
    expect(errorsOf(opts({ ...none, useCustomAlphabet: true, customAlphabet: '' }))).toEqual([
      t('random.customEmpty'),
    ]);
    expect(errorsOf(opts({ ...none }))).toEqual([t('random.noCategory')]);
  });

  it('refuses negative or fractional minimums', () => {
    expect(errorsOf(opts({ minDigits: -1 })).length).toBeGreaterThan(0);
    expect(errorsOf(opts({ minDigits: 1.5 })).length).toBeGreaterThan(0);
  });

  it('never returns a value together with errors', () => {
    const result = generateRandomPassword(opts({ length: 8, minDigits: 9 }));
    expect(result.ok).toBe(false);
    expect('value' in result).toBe(false);
  });
});

describe('entropy', () => {
  it('equals length · log2(alphabet) without minimums', () => {
    const analysis = analyzeRandomConfig(opts({ ...none, lowercase: true, length: 16 }));
    expect(analysis.ok && analysis.value.entropyBits).toBeCloseTo(16 * Math.log2(26), 10);
  });

  it('accounts exactly for minimums (inclusion–exclusion cross-check)', () => {
    // Strings of length L over 4 disjoint sets with at least one of each.
    const sizes = [26, 26, 10, DEFAULT_SYMBOLS.length].map(BigInt);
    const L = 20;
    let expected = 0n;
    for (let mask = 0; mask < 16; mask++) {
      let size = 0n;
      let bits = 0;
      sizes.forEach((s, i) => {
        if (mask & (1 << i)) bits++;
        else size += s;
      });
      expected += (bits % 2 === 0 ? 1n : -1n) * size ** BigInt(L);
    }
    const analysis = analyzeRandomConfig(base);
    expect(analysis.ok).toBe(true);
    if (analysis.ok) expect(analysis.value.entropyBits).toBeCloseTo(log2BigInt(expected), 9);
    // Minimums reduce the space: entropy is strictly below L · log2(pool).
    if (analysis.ok) expect(analysis.value.entropyBits).toBeLessThan(L * Math.log2(85));
  });

  it('decreases when ambiguous characters are excluded', () => {
    const a = analyzeRandomConfig(base);
    const b = analyzeRandomConfig(opts({ excludeAmbiguous: true }));
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) expect(b.value.entropyBits).toBeLessThan(a.value.entropyBits);
  });
});

describe('countConstrained / sampleConstrained', () => {
  const tiny: CharCategory[] = [
    { id: 'lowercase', chars: ['a', 'b'], min: 1 },
    { id: 'digits', chars: ['1'], min: 1 },
    { id: 'symbols', chars: ['#'], min: 0 },
  ];

  function bruteForce(categories: readonly CharCategory[], length: number): string[] {
    const pool = categories.flatMap((c) => c.chars);
    const results: string[] = [];
    const recurse = (prefix: string): void => {
      if (prefix.length === length) {
        const valid = categories.every(
          (c) => [...prefix].filter((ch) => c.chars.includes(ch)).length >= c.min,
        );
        if (valid) results.push(prefix);
        return;
      }
      for (const ch of pool) recurse(prefix + ch);
    };
    recurse('');
    return results;
  }

  it('matches a brute-force enumeration', () => {
    for (let length = 1; length <= 6; length++) {
      expect(countConstrained(tiny, length)).toBe(BigInt(bruteForce(tiny, length).length));
    }
    const other: CharCategory[] = [
      { id: 'lowercase', chars: ['a', 'b', 'c'], min: 2 },
      { id: 'uppercase', chars: ['X'], min: 1 },
    ];
    expect(countConstrained(other, 5)).toBe(BigInt(bruteForce(other, 5).length));
  });

  it('samples uniformly among all valid strings (chi-square)', () => {
    const length = 4;
    const valid = bruteForce(tiny, length);
    const perCell = 60;
    const samples = Array.from({ length: valid.length * perCell }, () =>
      sampleConstrained(tiny, length),
    );
    const counts = tally(samples);
    for (const s of counts.keys()) expect(valid).toContain(s);
    expect(counts.size).toBe(valid.length);
    expect(chiSquareUniform(counts.values(), valid.length)).toBeLessThan(
      chiSquareCritical(valid.length - 1),
    );
  });

  it('throws on an empty space', () => {
    expect(() => sampleConstrained([{ id: 'digits', chars: ['1'], min: 3 }], 2)).toThrow();
  });

  it('computes binomials correctly', () => {
    expect(binomial(5, 2)).toBe(10n);
    expect(binomial(20, 10)).toBe(184756n);
    expect(binomial(128, 64)).toBe(binomial(127, 63) + binomial(127, 64));
    expect(binomial(128, 3)).toBe(binomial(128, 125));
    expect(binomial(10, 11)).toBe(0n);
  });
});

describe('fuzzing', () => {
  it('never violates constraints on random valid configurations', () => {
    for (let i = 0; i < 300; i++) {
      const length = 8 + randomInt(121);
      const options = opts({
        length,
        minLowercase: randomInt(4),
        minUppercase: randomInt(4),
        minDigits: randomInt(4),
        minSymbols: randomInt(4),
        excludeAmbiguous: randomInt(2) === 1,
      });
      const totalMin =
        options.minLowercase + options.minUppercase + options.minDigits + options.minSymbols;
      if (totalMin > length) {
        expect(errorsOf(options).length).toBeGreaterThan(0);
        continue;
      }
      const value = generate(options);
      expect([...value]).toHaveLength(length);
      expect(count(value, LOWERCASE)).toBeGreaterThanOrEqual(options.minLowercase);
      expect(count(value, UPPERCASE)).toBeGreaterThanOrEqual(options.minUppercase);
      expect(count(value, DIGITS)).toBeGreaterThanOrEqual(options.minDigits);
      expect(count(value, DEFAULT_SYMBOLS)).toBeGreaterThanOrEqual(options.minSymbols);
      if (options.excludeAmbiguous) for (const c of value) expect(AMBIGUOUS_CHARS).not.toContain(c);
    }
  });
});
