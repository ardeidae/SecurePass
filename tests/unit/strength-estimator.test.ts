import { beforeAll, describe, expect, it } from 'vitest';
import { createStrengthEstimator, type StrengthEstimator } from '../../src/core/strength-estimator';
import { generateRandomPassword, DEFAULT_SYMBOLS } from '../../src/core/password-generator';

let estimator: StrengthEstimator;

beforeAll(async () => {
  estimator = await createStrengthEstimator();
}, 60_000);

describe('strength estimator (zxcvbn-ts, local)', () => {
  it('rates common passwords as weak with a French warning', () => {
    for (const pwd of ['password', 'azerty123', 'motdepasse', '123456']) {
      const report = estimator.estimate(pwd);
      expect(report.score).toBeLessThanOrEqual(1);
    }
    const report = estimator.estimate('password');
    expect(report.warning).toBeTruthy();
    expect(report.warning).toMatch(/[éèà]|mot de passe/i);
  });

  it('rates strong random passwords as excellent', () => {
    const result = generateRandomPassword({
      length: 24,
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
    });
    if (!result.ok) throw new Error('generation failed');
    const report = estimator.estimate(result.value.value);
    expect(report.score).toBe(4);
    expect(report.guessesLog10).toBeGreaterThan(20);
    expect(typeof report.crackTimeDisplay).toBe('string');
  });

  it('handles very long inputs quickly', () => {
    const start = performance.now();
    estimator.estimate('a'.repeat(1000));
    expect(performance.now() - start).toBeLessThan(5000);
  });
});

describe('strength estimator in English', () => {
  it('gives its feedback in English, with the same score', async () => {
    const english = await createStrengthEstimator('en');
    const report = english.estimate('password');
    expect(report.score).toBe(estimator.estimate('password').score);
    expect(report.warning).toBeTruthy();
    expect(report.warning).not.toMatch(/[éèà]/);
    expect(report.crackTimeDisplay).not.toEqual(estimator.estimate('password').crackTimeDisplay);
  }, 60_000);
});
