/**
 * Strength estimation with zxcvbn-ts, entirely local.
 *
 * zxcvbn estimates how many guesses an attacker using dictionaries, patterns and
 * common substitutions would need. It is complementary to the theoretical entropy:
 * entropy describes the generator, zxcvbn describes one concrete output.
 *
 * Dictionaries are bundled at build time (no CDN, no network). The "pwned" matcher,
 * which would query a remote API, is deliberately NOT installed.
 */
import type { ZxcvbnFactory, ZxcvbnResult } from '@zxcvbn-ts/core';

export type StrengthScore = 0 | 1 | 2 | 3 | 4;

export interface StrengthReport {
  readonly score: StrengthScore;
  readonly guessesLog10: number;
  /** Indicative only: offline attack against a slow hash (10^4 guesses/s). */
  readonly crackTimeDisplay: string;
  readonly warning: string | null;
  readonly suggestions: readonly string[];
}

/** zxcvbn analysis is capped to keep it fast; generated values never exceed this. */
export const STRENGTH_MAX_LENGTH = 256;

export function toReport(result: ZxcvbnResult): StrengthReport {
  const score = result.score;
  return {
    score,
    guessesLog10: result.guessesLog10,
    crackTimeDisplay: result.crackTimes.offlineSlowHashingXPerSecond.display,
    warning: result.feedback.warning,
    suggestions: result.feedback.suggestions,
  };
}

export interface StrengthEstimator {
  estimate(password: string): StrengthReport;
}

let factory: Promise<ZxcvbnFactory> | undefined;

/**
 * Both dictionaries are always used: a password may mix languages. The feedback
 * and crack time texts are in French.
 */
async function loadFactory(): Promise<ZxcvbnFactory> {
  const [core, common, fr, en] = await Promise.all([
    import('@zxcvbn-ts/core'),
    import('@zxcvbn-ts/language-common'),
    import('@zxcvbn-ts/language-fr'),
    import('@zxcvbn-ts/language-en'),
  ]);
  return new core.ZxcvbnFactory({
    translations: fr.translations,
    graphs: common.adjacencyGraphs,
    dictionary: { ...common.dictionary, ...fr.dictionary, ...en.dictionary },
    useLevenshteinDistance: true,
    maxLength: STRENGTH_MAX_LENGTH,
  });
}

export async function createStrengthEstimator(): Promise<StrengthEstimator> {
  factory ??= loadFactory();
  const zxcvbn = await factory;
  return {
    estimate(password: string): StrengthReport {
      return toReport(zxcvbn.check(password.slice(0, STRENGTH_MAX_LENGTH)));
    },
  };
}
