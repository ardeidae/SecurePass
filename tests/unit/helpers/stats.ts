/**
 * Statistical helpers. These tests can only detect gross bias; they complement,
 * and do not replace, the mathematical argument documented in the source code.
 */

/** Pearson chi-square statistic against a uniform distribution over `categories` cells. */
export function chiSquareUniform(counts: Iterable<number>, categories: number): number {
  const values = [...counts];
  while (values.length < categories) values.push(0);
  const total = values.reduce((a, b) => a + b, 0);
  const expected = total / categories;
  return values.reduce((sum, observed) => sum + (observed - expected) ** 2 / expected, 0);
}

/**
 * Critical value of the chi-square distribution for `df` degrees of freedom at a
 * very small false-positive rate (~1e-6), via the Wilson–Hilferty approximation.
 * The threshold is deliberately strict to keep the test suite non-flaky.
 */
export function chiSquareCritical(df: number): number {
  const z = 4.75;
  const a = 2 / (9 * df);
  return df * (1 - a + z * Math.sqrt(a)) ** 3;
}

export function tally<T>(values: Iterable<T>): Map<T, number> {
  const map = new Map<T, number>();
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
  return map;
}

/** Deterministic source replaying the given 32-bit values, for white-box tests. */
export function scriptedSource(values: number[]): {
  fillUint32(buffer: Uint32Array<ArrayBuffer>): void;
  readonly consumed: number;
} {
  let index = 0;
  return {
    fillUint32(buffer: Uint32Array<ArrayBuffer>): void {
      for (let i = 0; i < buffer.length; i++) {
        if (index >= values.length) throw new Error('scriptedSource exhausted');
        buffer[i] = values[index++] as number;
      }
    },
    get consumed() {
      return index;
    },
  };
}
