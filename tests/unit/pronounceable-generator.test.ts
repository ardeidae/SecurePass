import { describe, expect, it } from 'vitest';
import {
  PHONETIC_ALPHABETS,
  PRONOUNCEABLE_DEFAULT_SYMBOLS,
  analyzePronounceableConfig,
  generatePronounceable,
  resolvePronounceable,
} from '../../src/core/pronounceable-generator';
import { analyzeRandomConfig, DEFAULT_SYMBOLS } from '../../src/core/password-generator';
import { binomial, log2BigInt } from '../../src/core/entropy';
import type { PronounceableOptions } from '../../src/types/settings';
import { chiSquareCritical, chiSquareUniform, tally } from './helpers/stats';

const base: PronounceableOptions = {
  enabled: true,
  length: 12,
  language: 'fr',
  uppercase: true,
  digits: true,
  digitCount: 1,
  symbols: true,
  symbolCount: 1,
  symbolSet: PRONOUNCEABLE_DEFAULT_SYMBOLS,
  excludeChars: '',
};
const opts = (o: Partial<PronounceableOptions>): PronounceableOptions => ({ ...base, ...o });

function generate(options: PronounceableOptions): string {
  const r = generatePronounceable(options);
  if (!r.ok) throw new Error(r.errors.join(' | '));
  return r.value.value;
}

describe('generatePronounceable', () => {
  it('produces the exact length with a syllabic shape', () => {
    for (let length = 8; length <= 64; length++) {
      const value = generate(opts({ length }));
      expect(value).toHaveLength(length);
      const letters = value.replace(/[^A-Za-z]/g, '').toLowerCase();
      // Alternating consonant / vowel, with an optional final consonant.
      const { consonants, vowels } = PHONETIC_ALPHABETS.fr;
      [...letters].forEach((c, i) => {
        expect(i % 2 === 0 ? consonants : vowels).toContain(c);
      });
    }
  });

  it('starts with a syllable and never splits a syllable', () => {
    for (let i = 0; i < 200; i++) {
      const value = generate(opts({ digitCount: 3, symbolCount: 2, length: 16 }));
      expect(value).toMatch(/^[A-Za-z]/);
      // Every run of letters has an even length, except the last one (final consonant).
      const runs = value.split(/[^A-Za-z]+/).filter(Boolean);
      runs.slice(0, -1).forEach((run) => {
        expect(run.length % 2).toBe(0);
      });
    }
  });

  it('includes the requested number of digits and special characters', () => {
    for (let i = 0; i < 100; i++) {
      const value = generate(opts({ digitCount: 3, symbolCount: 2, length: 16 }));
      expect(value.replace(/[^0-9]/g, '')).toHaveLength(3);
      expect([...value].filter((c) => PRONOUNCEABLE_DEFAULT_SYMBOLS.includes(c))).toHaveLength(2);
    }
  });

  it('has at least one uppercase letter when enabled, none otherwise', () => {
    for (let i = 0; i < 100; i++) expect(generate(base)).toMatch(/[A-Z]/);
    for (let i = 0; i < 50; i++) expect(generate(opts({ uppercase: false }))).not.toMatch(/[A-Z]/);
  });

  it('can generate letters only', () => {
    expect(generate(opts({ digits: false, symbols: false }))).toMatch(/^[A-Za-z]{12}$/);
  });

  it('excludes letters case-insensitively, digits and symbols', () => {
    const options = opts({ excludeChars: 'BdA0123!@', length: 40, digitCount: 5, symbolCount: 5 });
    for (let i = 0; i < 50; i++) {
      for (const c of generate(options)) expect('bBdDaA0123!@').not.toContain(c);
    }
  });

  it('supports the English alphabet', () => {
    const letters = generate(
      opts({ language: 'en', uppercase: false, digits: false, symbols: false }),
    );
    [...letters].forEach((c, i) => {
      const { consonants, vowels } = PHONETIC_ALPHABETS.en;
      expect(i % 2 === 0 ? consonants : vowels).toContain(c);
    });
  });

  it('refuses impossible configurations', () => {
    expect(generatePronounceable(opts({ length: 7 })).ok).toBe(false);
    expect(generatePronounceable(opts({ length: 65 })).ok).toBe(false);
    expect(generatePronounceable(opts({ length: 8, digitCount: 3, symbolCount: 2 })).ok).toBe(
      false,
    );
    expect(generatePronounceable(opts({ excludeChars: 'aeiouy' })).ok).toBe(false);
    expect(generatePronounceable(opts({ excludeChars: PHONETIC_ALPHABETS.fr.consonants })).ok).toBe(
      false,
    );
    expect(generatePronounceable(opts({ excludeChars: '0123456789' })).ok).toBe(false);
    expect(generatePronounceable(opts({ symbolSet: '' })).ok).toBe(false);
    expect(generatePronounceable(opts({ symbolSet: '!a' })).ok).toBe(false);
    expect(generatePronounceable(opts({ digitCount: 0 })).ok).toBe(false);
  });
});

describe('pronounceable entropy', () => {
  it('matches the documented formula', () => {
    // length 12, 1 digit, 1 symbol → 10 letters → 5 syllables, no final consonant.
    const { consonants, vowels } = PHONETIC_ALPHABETS.fr;
    const S = 5;
    const k = 2;
    const expected =
      (BigInt(consonants.length) * BigInt(vowels.length)) ** BigInt(S) *
      (2n ** BigInt(S) - 1n) *
      binomial(S - 1 + k, k) *
      binomial(k, 1) *
      10n *
      BigInt(PRONOUNCEABLE_DEFAULT_SYMBOLS.length);
    const r = analyzePronounceableConfig(base);
    expect(r.ok && r.value.entropyBits).toBeCloseTo(log2BigInt(expected), 9);
  });

  it('is much lower than a random password of the same length', () => {
    const p = analyzePronounceableConfig(opts({ length: 16 }));
    const r = analyzeRandomConfig({
      length: 16,
      lowercase: true,
      uppercase: true,
      digits: true,
      symbols: true,
      symbolSet: DEFAULT_SYMBOLS,
      useCustomAlphabet: false,
      customAlphabet: '',
      excludeAmbiguous: false,
      excludeChars: '',
      minLowercase: 0,
      minUppercase: 0,
      minDigits: 0,
      minSymbols: 0,
    });
    expect(p.ok && r.ok).toBe(true);
    if (p.ok && r.ok) expect(p.value.entropyBits).toBeLessThan(r.value.entropyBits - 25);
  });

  it('counts the real space: enumerated outputs match the computed size and are uniform', () => {
    // Tiny space through exclusions: consonants {b, d}, vowels {a}, digits {1, 2}, codas {l}.
    const keepConsonants = 'bdl';
    const options = opts({
      length: 8,
      uppercase: true,
      digits: true,
      digitCount: 1,
      symbols: false,
      excludeChars:
        [...PHONETIC_ALPHABETS.fr.consonants].filter((c) => !keepConsonants.includes(c)).join('') +
        'eiou' +
        '03456789',
    });
    const space = resolvePronounceable(options);
    expect(space.ok).toBe(true);
    if (!space.ok) return;
    // 7 letters → 3 syllables + final consonant; consonants {b,d,l}, vowels {a}, codas {l}.
    // (3·1)^3 · 1 · (2^3 − 1) · C(3, 1) · C(1, 1) · 2 = 27 · 7 · 3 · 2 = 1134.
    expect(space.value.count).toBe(1134n);
    const total = Number(space.value.count);
    const samples = Array.from({ length: total * 40 }, () => generate(options));
    const counts = tally(samples);
    expect(counts.size).toBe(total);
    expect(chiSquareUniform(counts.values(), total)).toBeLessThan(chiSquareCritical(total - 1));
  });
});
