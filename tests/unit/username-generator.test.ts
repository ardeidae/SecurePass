import { describe, expect, it } from 'vitest';
import {
  USERNAME_SEPARATORS,
  analyzeUsernameConfig,
  generateUsername,
} from '../../src/core/username-generator';
import { formatCombinations } from '../../src/components/password-strength';
import { defaultSettings, sanitizeSettings } from '../../src/services/settings-storage';
import type { UsernameOptions } from '../../src/types/settings';
import fr from '../../src/data/wordlists/fr.json';
import en from '../../src/data/wordlists/en.json';
import { chiSquareCritical, chiSquareUniform, tally } from './helpers/stats';

const base = defaultSettings().username;
const opts = (o: Partial<UsernameOptions>): UsernameOptions => ({ ...base, ...o });

function generate(options: UsernameOptions, words: readonly string[] = fr): string {
  const result = generateUsername(options, words);
  if (!result.ok) throw new Error(result.errors.join(' | '));
  return result.value.value;
}

describe('generateUsername', () => {
  it('produces a capitalized word followed by 4 digits by default', () => {
    for (let i = 0; i < 100; i++) {
      const value = generate(base);
      const match = /^([A-Z][a-z]+)(\d{4})$/.exec(value);
      expect(match, value).not.toBeNull();
      expect(fr).toContain(match?.[1]?.toLowerCase());
    }
  });

  it('respects the number of words and every separator', () => {
    for (const separator of USERNAME_SEPARATORS) {
      for (let wordCount = 1; wordCount <= 4; wordCount++) {
        const value = generate(
          opts({ wordCount, separator, digitCount: 0, capitalize: false }),
          en,
        );
        if (separator !== '') {
          const parts = value.split(separator);
          expect(parts).toHaveLength(wordCount);
          for (const part of parts) expect(en).toContain(part);
        } else {
          expect(value).toMatch(/^[a-z]+$/);
        }
      }
    }
  });

  it('respects the number of digits, from 0 to 8', () => {
    for (let digitCount = 0; digitCount <= 8; digitCount++) {
      const value = generate(opts({ digitCount }));
      expect(value.replace(/\D/g, '')).toHaveLength(digitCount);
      expect(value).toMatch(new RegExp(`\\D${digitCount > 0 ? `\\d{${digitCount}}` : ''}$`));
    }
  });

  it('keeps lowercase words when capitalization is off', () => {
    expect(generate(opts({ capitalize: false, wordCount: 3, separator: '.' }))).toMatch(
      /^[a-z]+\.[a-z]+\.[a-z]+\d{4}$/,
    );
  });

  it('draws words and digits uniformly (chi-square on a small list)', () => {
    const list = ['alpha', 'bravo', 'charlie'];
    const values = Array.from({ length: 6000 }, () =>
      generate(opts({ capitalize: false, digitCount: 1 }), list),
    );
    const words = tally(values.map((v) => v.slice(0, -1)));
    const digits = tally(values.map((v) => v.slice(-1)));
    expect(chiSquareUniform(words.values(), 3)).toBeLessThan(chiSquareCritical(2));
    expect(chiSquareUniform(digits.values(), 10)).toBeLessThan(chiSquareCritical(9));
  });

  it('refuses invalid configurations', () => {
    for (const bad of [
      opts({ wordCount: 0 }),
      opts({ wordCount: 5 }),
      opts({ digitCount: -1 }),
      opts({ digitCount: 9 }),
      opts({ separator: ' ' }),
      opts({ separator: '+' }),
    ]) {
      expect(generateUsername(bad, fr).ok).toBe(false);
    }
    expect(generateUsername(base, ['solo']).ok).toBe(false);
  });
});

describe('username combinations', () => {
  const bits = (o: Partial<UsernameOptions>, words: readonly string[] = fr): number => {
    const result = analyzeUsernameConfig(opts(o), words);
    if (!result.ok) throw new Error(result.errors.join());
    return result.value.entropyBits;
  };

  it('equals words · log2(list size) + digits · log2(10)', () => {
    expect(bits({})).toBeCloseTo(Math.log2(fr.length) + 4 * Math.log2(10), 9);
    expect(bits({ wordCount: 3, digitCount: 0 }, en)).toBeCloseTo(3 * Math.log2(en.length), 9);
  });

  it('does not depend on capitalization or separator (no random choice)', () => {
    expect(bits({ capitalize: false, separator: '-' })).toBeCloseTo(bits({}), 9);
  });

  it('warns that the count is an upper bound without separator nor capitals', () => {
    const result = analyzeUsernameConfig(
      opts({ wordCount: 2, separator: '', capitalize: false }),
      fr,
    );
    expect(result.ok && result.value.warnings.length).toBe(1);
    const single = analyzeUsernameConfig(
      opts({ wordCount: 1, separator: '', capitalize: false }),
      fr,
    );
    expect(single.ok && single.value.warnings.length).toBe(0);
  });

  it('formats the number of combinations for humans', () => {
    expect(formatCombinations(Math.log2(7766))).toBe('7\u202f800');
    expect(formatCombinations(Math.log2(77_660_000))).toBe('78 millions');
    expect(formatCombinations(Math.log2(7766) * 2 + 8 * Math.log2(10))).toBe('10¹⁵');
  });
});

describe('username settings', () => {
  it('sanitizes the stored username section', () => {
    const settings = sanitizeSettings({
      ...defaultSettings(),
      username: { wordCount: 9, language: 'de', separator: '+', capitalize: 'yes', digitCount: 42 },
    });
    expect(settings.username).toEqual(defaultSettings().username);
  });

  it('accepts settings saved before the username tab existed', () => {
    const older: Partial<ReturnType<typeof defaultSettings>> = defaultSettings();
    delete older.username;
    expect(sanitizeSettings(older).username).toEqual(defaultSettings().username);
  });

  it('round-trips valid values', () => {
    const settings = defaultSettings();
    settings.mode = 'username';
    settings.username = {
      wordCount: 2,
      language: 'en',
      separator: '_',
      capitalize: false,
      digitCount: 0,
    };
    expect(sanitizeSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
  });
});
