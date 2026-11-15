/**
 * Cryptographically secure random primitives.
 *
 * Every random decision in the application goes through this module, which relies
 * exclusively on the Web Crypto API (`crypto.getRandomValues`). There is no custom
 * PRNG, no seed and no `Math.random()`.
 *
 * Unbiased integer selection uses rejection sampling: a 32-bit value `v` is accepted
 * only if `v < limit`, where `limit` is the largest multiple of `max` that is
 * <= 2^32. Accepted values are uniform on [0, limit), and `limit` is a multiple of
 * `max`, so `v % max` is exactly uniform on [0, max). Each draw is accepted with
 * probability limit / 2^32 > 1/2, so the expected number of draws is < 2.
 */

/** Abstraction over the entropy source, so the selection logic can be tested. */
export interface RandomSource {
  /** Fills the array with uniformly distributed 32-bit values. */
  fillUint32(buffer: Uint32Array<ArrayBuffer>): void;
}

const UINT32_RANGE = 0x1_0000_0000;

function getCrypto(): Crypto {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error('Web Crypto API unavailable: cannot generate.');
  }
  return c;
}

/** Default source, backed by `crypto.getRandomValues()`. */
export const cryptoRandomSource: RandomSource = {
  fillUint32(buffer: Uint32Array<ArrayBuffer>): void {
    getCrypto().getRandomValues(buffer);
  },
};

/**
 * Largest multiple of `max` that is <= 2^32: 32-bit values below it are accepted,
 * values at or above it are rejected and redrawn.
 */
export function rejectionLimit(max: number): number {
  return UINT32_RANGE - (UINT32_RANGE % max);
}

/** Returns a uniformly distributed integer in [0, max). `max` must be in [1, 2^32]. */
export function randomInt(max: number, source: RandomSource = cryptoRandomSource): number {
  if (!Number.isInteger(max) || max < 1 || max > UINT32_RANGE) {
    throw new RangeError(`randomInt: invalid bound (${max})`);
  }
  if (max === 1) return 0;
  const limit = rejectionLimit(max);
  const buffer = new Uint32Array(1);
  for (;;) {
    source.fillUint32(buffer);
    const value = buffer[0] as number;
    if (value < limit) return value % max;
  }
}

/** Number of bits needed to write `n` (n > 0). */
function bitLength(n: bigint): number {
  return n.toString(2).length;
}

/**
 * Returns a uniformly distributed bigint in [0, max) using rejection sampling on
 * the smallest number of bits able to represent `max - 1`.
 */
export function randomBigInt(max: bigint, source: RandomSource = cryptoRandomSource): bigint {
  if (max < 1n) throw new RangeError('randomBigInt: invalid bound');
  if (max === 1n) return 0n;
  if (max <= BigInt(UINT32_RANGE)) return BigInt(randomInt(Number(max), source));
  const bits = bitLength(max - 1n);
  const words = Math.ceil(bits / 32);
  const mask = (1n << BigInt(bits)) - 1n;
  const buffer = new Uint32Array(words);
  for (;;) {
    source.fillUint32(buffer);
    let value = 0n;
    for (const word of buffer) value = (value << 32n) | BigInt(word);
    value &= mask;
    // Accepted with probability max / 2^bits > 1/2.
    if (value < max) return value;
  }
}

/** Returns a uniformly chosen element of a non-empty array. */
export function randomElement<T>(
  items: readonly T[],
  source: RandomSource = cryptoRandomSource,
): T {
  if (items.length === 0) throw new RangeError('randomElement: empty array');
  return items[randomInt(items.length, source)] as T;
}

/**
 * In-place Fisher–Yates (Durstenfeld) shuffle. For i from n-1 down to 1, swaps
 * item i with an item chosen uniformly in [0, i]. There are n·(n-1)·…·2 = n!
 * equally likely execution paths, each producing a distinct permutation, so every
 * permutation has probability exactly 1/n!.
 */
export function shuffle<T>(items: T[], source: RandomSource = cryptoRandomSource): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, source);
    const tmp = items[i] as T;
    items[i] = items[j] as T;
    items[j] = tmp;
  }
  return items;
}
