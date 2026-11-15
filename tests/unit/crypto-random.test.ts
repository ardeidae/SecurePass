import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cryptoRandomSource,
  randomBigInt,
  randomElement,
  randomInt,
  rejectionLimit,
  shuffle,
} from '../../src/core/crypto-random';
import { chiSquareCritical, chiSquareUniform, scriptedSource, tally } from './helpers/stats';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('randomInt', () => {
  it('uses crypto.getRandomValues and never Math.random', () => {
    const cryptoSpy = vi.spyOn(globalThis.crypto, 'getRandomValues');
    const mathSpy = vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Math.random must not be used');
    });
    for (let i = 0; i < 100; i++) randomInt(10);
    expect(cryptoSpy).toHaveBeenCalled();
    expect(mathSpy).not.toHaveBeenCalled();
  });

  it('returns integers within [0, max)', () => {
    for (const max of [1, 2, 3, 7, 10, 26, 94, 1000, 7776, 2 ** 31 + 1, 2 ** 32]) {
      for (let i = 0; i < 200; i++) {
        const v = randomInt(max);
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(max);
      }
    }
  });

  it('rejects invalid bounds', () => {
    for (const max of [0, -1, 1.5, Number.NaN, 2 ** 32 + 1]) {
      expect(() => randomInt(max)).toThrow(RangeError);
    }
  });

  it('accepts a region that is an exact multiple of max (proof of non-bias)', () => {
    // Every residue class mod max has exactly limit / max preimages in [0, limit).
    for (const max of [2, 3, 5, 7, 10, 26, 62, 94, 7766, 7772, 123456789, 2 ** 31 + 1]) {
      const limit = rejectionLimit(max);
      expect(limit % max).toBe(0);
      expect(limit).toBeLessThanOrEqual(2 ** 32);
      expect(2 ** 32 - limit).toBeLessThan(max);
    }
  });

  it('rejects values at or above the limit and redraws', () => {
    // 2^32 mod 3 = 1, so the only rejected value is 2^32 - 1.
    const source = scriptedSource([0xffffffff, 0xffffffff, 5]);
    expect(randomInt(3, source)).toBe(5 % 3);
    expect(source.consumed).toBe(3);
    // For max = 10, limit = 4294967290: 4294967290..4294967295 are rejected.
    const source10 = scriptedSource([4294967290, 4294967295, 4294967289]);
    expect(randomInt(10, source10)).toBe(4294967289 % 10);
    expect(source10.consumed).toBe(3);
  });

  it('is statistically uniform for a non power of two', () => {
    const max = 7;
    const samples = 70_000;
    const counts = tally(Array.from({ length: samples }, () => randomInt(max)));
    expect(chiSquareUniform(counts.values(), max)).toBeLessThan(chiSquareCritical(max - 1));
  });
});

describe('randomBigInt', () => {
  it('returns values within [0, max) for large bounds', () => {
    const max = 2n ** 200n + 12345n;
    for (let i = 0; i < 200; i++) {
      const v = randomBigInt(max);
      expect(v >= 0n && v < max).toBe(true);
    }
  });

  it('uses rejection sampling on the minimal bit length', () => {
    // max = 2^33 + 1 needs 34 bits (2 words, top word masked to 2 bits).
    const max = 2n ** 33n + 1n;
    // First draw: top = 3 (masked) → value >= max → rejected. Second draw: top = 0, low = 42.
    const source = scriptedSource([3, 0, 0, 42]);
    expect(randomBigInt(max, source)).toBe(42n);
    expect(source.consumed).toBe(4);
  });

  it('is statistically uniform', () => {
    const max = 5n;
    const counts = tally(Array.from({ length: 50_000 }, () => randomBigInt(max)));
    expect(chiSquareUniform(counts.values(), 5)).toBeLessThan(chiSquareCritical(4));
  });

  it('rejects invalid bounds', () => {
    expect(() => randomBigInt(0n)).toThrow(RangeError);
  });
});

describe('randomElement', () => {
  it('picks an element of the array', () => {
    const items = ['a', 'b', 'c'];
    for (let i = 0; i < 50; i++) expect(items).toContain(randomElement(items));
  });

  it('refuses an empty array', () => {
    expect(() => randomElement([])).toThrow(RangeError);
  });
});

describe('shuffle (Fisher–Yates)', () => {
  it('keeps the same elements', () => {
    const items = Array.from({ length: 100 }, (_, i) => i);
    const shuffled = shuffle([...items]);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
  });

  it('produces every permutation of 4 elements uniformly', () => {
    const trials = 48_000;
    const counts = tally(
      Array.from({ length: trials }, () => shuffle(['a', 'b', 'c', 'd']).join('')),
    );
    expect(counts.size).toBe(24);
    expect(chiSquareUniform(counts.values(), 24)).toBeLessThan(chiSquareCritical(23));
  });

  it('places each element uniformly at each position', () => {
    const n = 6;
    const trials = 30_000;
    const positions = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let t = 0; t < trials; t++) {
      shuffle(Array.from({ length: n }, (_, i) => i)).forEach((value, index) => {
        const row = positions[value] as number[];
        row[index] = (row[index] ?? 0) + 1;
      });
    }
    for (const row of positions) {
      expect(chiSquareUniform(row, n)).toBeLessThan(chiSquareCritical(n - 1));
    }
  });

  it('follows the Durstenfeld algorithm exactly (white-box)', () => {
    // n = 3: draws j for i = 2 (max 3) then i = 1 (max 2).
    const source = scriptedSource([0, 1]);
    // i = 2, j = 0: swap(2, 0) → c b a; i = 1, j = 1: no change.
    expect(shuffle(['a', 'b', 'c'], source)).toEqual(['c', 'b', 'a']);
  });

  it('handles empty and single-element arrays', () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle(['x'])).toEqual(['x']);
  });
});

describe('cryptoRandomSource', () => {
  it('fills the buffer', () => {
    const buffer = new Uint32Array(64);
    cryptoRandomSource.fillUint32(buffer);
    expect(buffer.some((v) => v !== 0)).toBe(true);
  });
});
