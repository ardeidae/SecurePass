import { describe, expect, it } from 'vitest';
import {
  PASSPHRASE_DEFAULT_SYMBOLS,
  analyzePassphraseConfig,
  generatePassphrase,
  validateWordlist,
} from '../../src/core/passphrase-generator';
import fr from '../../src/data/wordlists/fr.json';
import en from '../../src/data/wordlists/en.json';
import type { PassphraseOptions } from '../../src/types/settings';
import { chiSquareCritical, chiSquareUniform, tally } from './helpers/stats';

const base: PassphraseOptions = {
  wordCount: 6,
  language: 'en',
  separator: '-',
  capitalization: 'lower',
  includeDigit: false,
  includeSymbol: false,
  symbolSet: PASSPHRASE_DEFAULT_SYMBOLS,
};
const opts = (o: Partial<PassphraseOptions>): PassphraseOptions => ({ ...base, ...o });

function generate(options: PassphraseOptions, words: readonly string[] = en): string {
  const result = generatePassphrase(options, words);
  if (!result.ok) throw new Error(result.errors.join(' | '));
  return result.value.value;
}

describe('embedded word lists', () => {
  for (const [name, list] of [
    ['fr', fr],
    ['en', en],
  ] as const) {
    it(`${name} list is large, unique and lowercase ASCII`, () => {
      expect(validateWordlist(list)).toEqual([]);
      expect(list.length).toBeGreaterThanOrEqual(7700);
      expect(list.length).toBeLessThanOrEqual(7776);
    });
  }
});

describe('generatePassphrase', () => {
  it('produces the requested number of words from the list', () => {
    for (let wordCount = 3; wordCount <= 15; wordCount++) {
      const words = generate(opts({ wordCount })).split('-');
      expect(words).toHaveLength(wordCount);
      for (const w of words) expect(en).toContain(w);
    }
  });

  it('uses the French list', () => {
    for (const w of generate(opts({ language: 'fr' }), fr).split('-')) expect(fr).toContain(w);
  });

  it('supports every separator', () => {
    for (const separator of ['-', '_', '.', ' ', '+=']) {
      expect(generate(opts({ separator })).split(separator)).toHaveLength(6);
    }
    expect(generate(opts({ separator: '' }))).toMatch(/^[a-z]+$/);
  });

  it('applies capitalization modes', () => {
    expect(generate(opts({ capitalization: 'lower' }))).toMatch(/^[a-z-]+$/);
    expect(generate(opts({ capitalization: 'upper' }))).toMatch(/^[A-Z-]+$/);
    for (const w of generate(opts({ capitalization: 'title' })).split('-')) {
      expect(w).toMatch(/^[A-Z][a-z]*$/);
    }
    const seen = new Set<string>();
    for (let i = 0; i < 50; i++) {
      for (const w of generate(opts({ capitalization: 'random' })).split('-')) {
        expect(w).toMatch(/^[A-Za-z][a-z]*$/);
        seen.add(w[0] === w[0]?.toUpperCase() ? 'upper' : 'lower');
      }
    }
    expect(seen.size).toBe(2);
  });

  it('adds exactly one digit and one special character when requested', () => {
    for (let i = 0; i < 100; i++) {
      const value = generate(opts({ includeDigit: true, includeSymbol: true }));
      expect(value.replace(/[^0-9]/g, '')).toHaveLength(1);
      expect([...value].filter((c) => PASSPHRASE_DEFAULT_SYMBOLS.includes(c))).toHaveLength(1);
    }
  });

  it('picks words uniformly (chi-square on a small list)', () => {
    const list = ['alpha', 'bravo', 'charlie', 'delta', 'echo'];
    const words = Array.from({ length: 4000 }, () =>
      generate(opts({ wordCount: 5 }), list).split('-'),
    ).flat();
    const counts = tally(words);
    expect(chiSquareUniform(counts.values(), list.length)).toBeLessThan(
      chiSquareCritical(list.length - 1),
    );
  });

  it('refuses invalid configurations', () => {
    expect(generatePassphrase(opts({ wordCount: 2 }), en).ok).toBe(false);
    expect(generatePassphrase(opts({ wordCount: 16 }), en).ok).toBe(false);
    expect(generatePassphrase(opts({ separator: 'x' }), en).ok).toBe(false);
    expect(generatePassphrase(opts({ separator: '1' }), en).ok).toBe(false);
    expect(generatePassphrase(opts({ separator: '----' }), en).ok).toBe(false);
    expect(generatePassphrase(opts({ separator: '\t' }), en).ok).toBe(false);
    expect(generatePassphrase(opts({ includeSymbol: true, symbolSet: '' }), en).ok).toBe(false);
    expect(generatePassphrase(opts({ includeSymbol: true, symbolSet: 'ab' }), en).ok).toBe(false);
    expect(generatePassphrase(base, ['only']).ok).toBe(false);
    expect(generatePassphrase(base, ['dup', 'dup', 'x']).ok).toBe(false);
  });
});

describe('passphrase entropy', () => {
  const bits = (o: Partial<PassphraseOptions>, words: readonly string[] = en): number => {
    const r = analyzePassphraseConfig(opts(o), words);
    if (!r.ok) throw new Error(r.errors.join());
    return r.value.entropyBits;
  };

  it('equals words · log2(list size)', () => {
    expect(bits({ wordCount: 6 })).toBeCloseTo(6 * Math.log2(en.length), 9);
    expect(bits({ wordCount: 4 }, fr)).toBeCloseTo(4 * Math.log2(fr.length), 9);
  });

  it('adds one bit per word for random capitalization', () => {
    expect(bits({ capitalization: 'random' })).toBeCloseTo(6 * Math.log2(en.length) + 6, 9);
    expect(bits({ capitalization: 'title' })).toBeCloseTo(bits({}), 9);
  });

  it('accounts for the digit and the special character exactly', () => {
    const w = 6;
    const s = PASSPHRASE_DEFAULT_SYMBOLS.length;
    expect(bits({ includeDigit: true })).toBeCloseTo(bits({}) + Math.log2(10 * w), 9);
    expect(bits({ includeSymbol: true })).toBeCloseTo(bits({}) + Math.log2(s * w), 9);
  });

  it('warns that the entropy is an upper bound without separator', () => {
    const r = analyzePassphraseConfig(opts({ separator: '' }), en);
    expect(r.ok && r.value.warnings.length).toBeGreaterThan(0);
  });
});
