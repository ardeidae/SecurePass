import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SYMBOLS,
  describeRandomPool,
  generateRandomPassword,
} from '../../src/core/password-generator';
import {
  generatePassphrase,
  PASSPHRASE_DEFAULT_SYMBOLS,
} from '../../src/core/passphrase-generator';
import { generatePronounceable } from '../../src/core/pronounceable-generator';
import { formatPoolSummary } from '../../src/components/character-pool';
import { defaultSettings } from '../../src/services/settings-storage';
import { checkCustomAlphabet, checkSymbolSet } from '../../src/utils/validation';
import type { RandomPasswordOptions } from '../../src/types/settings';
import en from '../../src/data/wordlists/en.json';

const base = (): RandomPasswordOptions => ({
  ...defaultSettings().random,
  minLowercase: 0,
  minUppercase: 0,
  minDigits: 0,
  minSymbols: 0,
});
const opts = (o: Partial<RandomPasswordOptions>): RandomPasswordOptions => ({ ...base(), ...o });

function pool(o: Partial<RandomPasswordOptions>) {
  const result = describeRandomPool(opts(o));
  if (!result.ok) throw new Error(result.errors.join(' | '));
  return result.value;
}

const charsOf = (o: Partial<RandomPasswordOptions>, id: string): string[] =>
  pool(o)
    .categories.find((c) => c.id === id)
    ?.chars.slice() ?? [];

describe('special characters: symbols only', () => {
  it('refuses letters and digits of any script, accented included', () => {
    for (const char of ['a', 'Z', '7', 'é', 'É', 'ñ', 'ß', 'Ж', 'ω', '٣', '²', '中']) {
      const check = checkSymbolSet([char], 'Caractères spéciaux');
      expect(check.errors.length, char).toBeGreaterThan(0);
    }
  });

  it('refuses isolated combining marks and invisible characters', () => {
    for (const char of ['\u0301', '\u0308', ' ', '\u00a0', '\u200b', '\t']) {
      expect(checkSymbolSet([char], 'X').errors.length, JSON.stringify(char)).toBeGreaterThan(0);
    }
  });

  it('accepts non-ASCII symbols with a warning', () => {
    const check = checkSymbolSet(['€', '§', '£', '¤', '!'], 'Caractères spéciaux');
    expect(check.errors).toEqual([]);
    expect(check.warnings.length).toBe(1);
  });

  it('points to the custom alphabet when a letter is entered in random mode', () => {
    const result = generateRandomPassword(opts({ symbolSet: '!é' }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join()).toMatch(/é/);
      expect(result.errors.join()).toMatch(/alphabet personnalisé/);
    }
  });

  it('applies the same rule to passphrases and pronounceable passwords', () => {
    const passphrase = { ...defaultSettings().passphrase, includeSymbol: true, symbolSet: '!é' };
    expect(generatePassphrase(passphrase, en).ok).toBe(false);
    const pronounceable = { ...defaultSettings().pronounceable, symbolSet: '#ñ' };
    expect(generatePronounceable(pronounceable).ok).toBe(false);
    expect(
      generatePassphrase({ ...passphrase, symbolSet: PASSPHRASE_DEFAULT_SYMBOLS }, en).ok,
    ).toBe(true);
  });

  it('counts € and § as special characters for the minimum', () => {
    const options = opts({
      ...{ lowercase: true, uppercase: false, digits: false },
      symbolSet: '€§',
      minSymbols: 3,
    });
    for (let i = 0; i < 50; i++) {
      const result = generateRandomPassword(options);
      if (!result.ok) throw new Error(result.errors.join());
      expect([...result.value.value].filter((c) => '€§'.includes(c)).length).toBeGreaterThanOrEqual(
        3,
      );
    }
  });
});

describe('custom alphabet', () => {
  it('accepts letters and digits, accented included', () => {
    expect(checkCustomAlphabet(['a', 'é', 'ñ', '7', 'Ж'], 'A').errors).toEqual([]);
  });

  it('refuses invisible characters and isolated combining marks', () => {
    expect(checkCustomAlphabet(['a', ' '], 'A').errors.length).toBeGreaterThan(0);
    expect(checkCustomAlphabet(['\u0301'], 'A').errors.length).toBeGreaterThan(0);
  });

  it('normalizes decomposed accents (NFD) into single characters', () => {
    // "e" + combining acute accent: NFC turns it into a single "é".
    expect(charsOf({ useCustomAlphabet: true, customAlphabet: '€e\u0301' }, 'custom')).toEqual([
      '€',
      'é',
    ]);
  });

  it('only adds characters that are not already in an enabled category', () => {
    expect(charsOf({ useCustomAlphabet: true, customAlphabet: 'abcéñ' }, 'custom')).toEqual([
      'é',
      'ñ',
    ]);
    expect(
      charsOf({ lowercase: false, useCustomAlphabet: true, customAlphabet: 'abc' }, 'custom'),
    ).toEqual(['a', 'b', 'c']);
  });

  it('does not count towards lowercase / uppercase minimums', () => {
    // All 8 characters must be lowercase a-z: é (custom) can never appear.
    const options = opts({
      length: 8,
      uppercase: false,
      digits: false,
      symbols: false,
      minLowercase: 8,
      useCustomAlphabet: true,
      customAlphabet: 'éÉ',
    });
    for (let i = 0; i < 200; i++) {
      const result = generateRandomPassword(options);
      if (!result.ok) throw new Error(result.errors.join());
      expect(result.value.value).toMatch(/^[a-z]{8}$/);
    }
  });

  it('can impose a restricted set when every category is disabled', () => {
    const options = opts({
      lowercase: false,
      uppercase: false,
      digits: false,
      symbols: false,
      useCustomAlphabet: true,
      customAlphabet: '0123456789abcdef',
      length: 32,
    });
    const result = generateRandomPassword(options);
    expect(result.ok && result.value.value).toMatch(/^[0-9a-f]{32}$/);
    expect(result.ok && result.value.entropyBits).toBe(128);
  });
});

describe('exclusions', () => {
  it('are case-sensitive in random mode', () => {
    const lower = charsOf({ excludeChars: 'a' }, 'lowercase');
    const upper = charsOf({ excludeChars: 'a' }, 'uppercase');
    expect(lower).not.toContain('a');
    expect(lower).toHaveLength(25);
    expect(upper).toContain('A');
    expect(charsOf({ excludeChars: 'aA' }, 'uppercase')).not.toContain('A');
  });

  it('are case-insensitive for letters in pronounceable mode', () => {
    const options = { ...defaultSettings().pronounceable, excludeChars: 'B', length: 64 };
    for (let i = 0; i < 50; i++) {
      const result = generatePronounceable(options);
      if (!result.ok) throw new Error(result.errors.join());
      expect(result.value.value).not.toMatch(/[bB]/);
    }
  });

  it('win over the allowed special characters', () => {
    expect(charsOf({ symbolSet: '()#', excludeChars: '(' }, 'symbols')).toEqual([')', '#']);
    const result = generateRandomPassword(opts({ symbolSet: '()', excludeChars: '()' }));
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.errors.join()).toMatch(/aucun caractère disponible après les exclusions/);
  });

  it('win over the custom alphabet', () => {
    expect(
      charsOf({ useCustomAlphabet: true, customAlphabet: 'éñ', excludeChars: 'é' }, 'custom'),
    ).toEqual(['ñ']);
  });
});

describe('effective pool', () => {
  it('describes the default pool', () => {
    const p = pool({});
    expect(p.size).toBe(26 + 26 + 10 + DEFAULT_SYMBOLS.length);
    expect(formatPoolSummary(p)).toBe(
      `${p.size} caractères (26 minuscules · 26 majuscules · 10 chiffres · ${DEFAULT_SYMBOLS.length} spéciaux)`,
    );
  });

  it('reflects exclusions and additions', () => {
    expect(pool({ excludeAmbiguous: true }).size).toBe(85 - 9);
    expect(pool({ useCustomAlphabet: true, customAlphabet: 'éñ' }).size).toBe(87);
    expect(formatPoolSummary(pool({ useCustomAlphabet: true, customAlphabet: 'éñ' }))).toContain(
      '2 personnalisés',
    );
  });

  it('matches the entropy of a password without minimums', () => {
    const result = generateRandomPassword(opts({ length: 20 }));
    expect(result.ok && result.value.entropyBits).toBeCloseTo(20 * Math.log2(pool({}).size), 9);
  });

  it('reports impossible configurations', () => {
    expect(
      describeRandomPool(
        opts({ lowercase: false, uppercase: false, digits: false, symbols: false }),
      ).ok,
    ).toBe(false);
  });
});
