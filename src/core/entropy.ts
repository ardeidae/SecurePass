/** Helpers for exact entropy computation on large generation spaces. */

/** log2 of a positive bigint, accurate to double precision. */
export function log2BigInt(n: bigint): number {
  if (n <= 0n) throw new RangeError('log2BigInt: non-positive value');
  const bits = n.toString(2).length;
  if (bits <= 53) return Math.log2(Number(n));
  const shift = bits - 53;
  return Math.log2(Number(n >> BigInt(shift))) + shift;
}

const binomialCache: bigint[][] = [[1n]];

/** Binomial coefficient C(n, k) as a bigint. */
export function binomial(n: number, k: number): bigint {
  if (k < 0 || k > n || n < 0) return 0n;
  for (let i = binomialCache.length; i <= n; i++) {
    const prev = binomialCache[i - 1] as bigint[];
    const row: bigint[] = [1n];
    for (let j = 1; j < i; j++) row.push((prev[j - 1] as bigint) + (prev[j] as bigint));
    row.push(1n);
    binomialCache.push(row);
  }
  return (binomialCache[n] as bigint[])[k] as bigint;
}

export type EntropyLevel = 'very-weak' | 'weak' | 'fair' | 'strong' | 'very-strong';

/**
 * Indicative rating of a theoretical entropy. Thresholds follow common guidance
 * (e.g. ANSSI recommends >= 80 bits for most uses, >= 100 bits for long-term).
 */
export function rateEntropy(bits: number): EntropyLevel {
  if (bits < 40) return 'very-weak';
  if (bits < 64) return 'weak';
  if (bits < 80) return 'fair';
  if (bits < 100) return 'strong';
  return 'very-strong';
}
