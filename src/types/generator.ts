/** Generation modes, one per tab. Pronounceable passwords are a variant of `random`. */
export type GeneratorMode = 'random' | 'passphrase' | 'username';

export const GENERATOR_MODES: readonly GeneratorMode[] = ['random', 'passphrase', 'username'];

/** Outcome of a successful generation. */
export interface GenerationResult {
  /** The generated secret. Never persist or log it. */
  readonly value: string;
  /** Theoretical entropy in bits, computed from the real generation space. */
  readonly entropyBits: number;
  /** Non-blocking remarks about the configuration (e.g. non-ASCII characters). */
  readonly warnings: readonly string[];
}

/** Analysis of a configuration, without generating anything. */
export interface ConfigAnalysis {
  readonly entropyBits: number;
  readonly warnings: readonly string[];
}

export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly errors: readonly string[] };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function fail<T>(errors: readonly string[]): Result<T> {
  return { ok: false, errors };
}
