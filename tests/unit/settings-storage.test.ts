// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  defaultSettings,
  loadSettings,
  resetSettings,
  sanitizeSettings,
  saveSettings,
} from '../../src/services/settings-storage';
import { effectiveRandomOptions } from '../../src/app/options';
import { generatePassphrase } from '../../src/core/passphrase-generator';
import { generatePronounceable } from '../../src/core/pronounceable-generator';
import { generateRandomPassword } from '../../src/core/password-generator';
import en from '../../src/data/wordlists/en.json';

beforeEach(() => {
  localStorage.clear();
});

describe('settings storage', () => {
  it('fills in missing fields and rejects unknown modes', () => {
    const stored = { ...defaultSettings(), mode: 'pronounceable' } as unknown;
    expect(sanitizeSettings(stored).mode).toBe('random');
    const partial = defaultSettings() as unknown as { pronounceable: Record<string, unknown> };
    delete partial.pronounceable.enabled;
    expect(sanitizeSettings(partial).pronounceable.enabled).toBe(false);
  });

  it('returns defaults when nothing is stored', () => {
    expect(loadSettings()).toEqual(defaultSettings());
  });

  it('round-trips the settings', () => {
    const settings = defaultSettings();
    settings.theme = 'dark';
    settings.mode = 'passphrase';
    settings.maskByDefault = true;
    settings.random.length = 42;
    settings.random.minDigits = 4;
    settings.random.excludeAmbiguous = true;
    settings.random.customAlphabet = 'äöü';
    settings.passphrase.wordCount = 8;
    settings.passphrase.separator = ' ';
    settings.pronounceable.language = 'en';
    expect(saveSettings(settings)).toBe(true);
    expect(loadSettings()).toEqual(settings);
  });

  it('stores only whitelisted fields, never a generated value', () => {
    const polluted = {
      ...defaultSettings(),
      password: 'hunter2',
      history: ['a', 'b'],
      random: { ...defaultSettings().random, lastValue: 'secret' },
    };
    saveSettings(polluted);
    const raw = localStorage.getItem(STORAGE_KEY) ?? '';
    expect(raw).not.toContain('hunter2');
    expect(raw).not.toContain('history');
    expect(raw).not.toContain('secret');
    expect(Object.keys(JSON.parse(raw) as object).sort()).toEqual([
      'locale',
      'maskByDefault',
      'mode',
      'passphrase',
      'pronounceable',
      'random',
      'theme',
      'username',
      'version',
    ]);
  });

  it('never trusts stored data: invalid values fall back to defaults', () => {
    const d = defaultSettings();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        theme: 'neon',
        mode: '<script>',
        maskByDefault: 'yes',
        random: {
          length: 100000,
          minDigits: -3,
          lowercase: 'true',
          symbolSet: 42,
          uppercase: false,
        },
        passphrase: { wordCount: 2, language: 'de', separator: '-----', capitalization: 'weird' },
        pronounceable: null,
        __proto__: { polluted: true },
      }),
    );
    const loaded = loadSettings();
    expect(loaded.theme).toBe(d.theme);
    expect(loaded.mode).toBe(d.mode);
    expect(loaded.maskByDefault).toBe(d.maskByDefault);
    expect(loaded.random.length).toBe(d.random.length);
    expect(loaded.random.minDigits).toBe(d.random.minDigits);
    expect(loaded.random.lowercase).toBe(d.random.lowercase);
    expect(loaded.random.symbolSet).toBe(d.random.symbolSet);
    expect(loaded.random.uppercase).toBe(false); // valid values are kept
    expect(loaded.passphrase).toEqual(d.passphrase);
    expect(loaded.pronounceable).toEqual(d.pronounceable);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('handles corrupted JSON, oversized and non-object data', () => {
    for (const raw of ['{not json', 'null', '42', '[]', '"str"', 'x'.repeat(20_000)]) {
      localStorage.setItem(STORAGE_KEY, raw);
      expect(loadSettings()).toEqual(defaultSettings());
    }
  });

  it('handles unknown schema versions (keeps only the theme)', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 99, theme: 'dark', mode: 'passphrase' }),
    );
    expect(loadSettings()).toEqual({ ...defaultSettings(), theme: 'dark' });
  });

  it('survives an unavailable or failing storage', () => {
    const failing = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    } as unknown as Storage;
    expect(loadSettings(failing)).toEqual(defaultSettings());
    expect(saveSettings(defaultSettings(), failing)).toBe(false);
    expect(resetSettings(failing)).toEqual(defaultSettings());
    expect(loadSettings(null)).toEqual(defaultSettings());
  });

  it('resets the preferences', () => {
    const settings = defaultSettings();
    settings.random.length = 99;
    saveSettings(settings);
    expect(resetSettings()).toEqual(defaultSettings());
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(loadSettings()).toEqual(defaultSettings());
  });

  it('defaults produce valid generations in every mode', () => {
    const d = defaultSettings();
    expect(generateRandomPassword(effectiveRandomOptions(d.random)).ok).toBe(true);
    expect(generatePassphrase(d.passphrase, en).ok).toBe(true);
    expect(generatePronounceable(d.pronounceable).ok).toBe(true);
  });

  it('sanitizeSettings is idempotent', () => {
    const d = defaultSettings();
    expect(sanitizeSettings(sanitizeSettings(d))).toEqual(d);
  });
});

describe('effectiveRandomOptions', () => {
  it('ignores minimums of disabled categories', () => {
    const options = {
      ...defaultSettings().random,
      digits: false,
      minDigits: 5,
      symbols: false,
      minSymbols: 3,
    };
    const effective = effectiveRandomOptions(options);
    expect(effective.minDigits).toBe(0);
    expect(effective.minSymbols).toBe(0);
    expect(effective.minLowercase).toBe(options.minLowercase);
    expect(generateRandomPassword(effective).ok).toBe(true);
    expect(generateRandomPassword(options).ok).toBe(false);
  });
});
