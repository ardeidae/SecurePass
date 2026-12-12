/**
 * Displays two distinct indicators:
 *  - the theoretical entropy of the generator (exact, from the generation space);
 *  - the zxcvbn-ts estimate of the concrete output (score 0–4, label, feedback).
 * The strength is conveyed by text, not only by colour.
 */
import { rateEntropy } from '../core/entropy';
import { intlLocale, t } from '../i18n';
import type { StrengthReport } from '../core/strength-estimator';

export interface StrengthElements {
  readonly entropyTitle: HTMLElement;
  readonly entropyHelp: HTMLElement;
  /** Container of the zxcvbn estimate, hidden for usernames. */
  readonly estimate: HTMLElement;
  readonly entropyValue: HTMLElement;
  readonly entropyMeter: HTMLElement;
  readonly strengthLabel: HTMLElement;
  readonly segments: HTMLElement;
  readonly detail: HTMLElement;
  readonly feedback: HTMLUListElement;
}

const ENTROPY_SCALE_MAX = 128;

export function formatBits(bits: number): string {
  return new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: bits < 10 ? 1 : 0 }).format(
    bits,
  );
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Human-readable number of combinations for 2^bits values, e.g. "67 millions" or "10²³". */
export function formatCombinations(bits: number): string {
  const count = 2 ** bits;
  if (count < 1e15) {
    return new Intl.NumberFormat(intlLocale(), {
      notation: count < 1e6 ? 'standard' : 'compact',
      compactDisplay: 'long',
      maximumSignificantDigits: 2,
    }).format(count);
  }
  const exponent = String(Math.floor(bits * Math.log10(2)));
  return `10${[...exponent].map((d) => SUPERSCRIPT[Number(d)] ?? d).join('')}`;
}

const TEXTS = {
  secret: { title: 'entropy.title', help: 'entropy.help' },
  username: { title: 'combinations.title', help: 'combinations.help' },
} as const;

export class PasswordStrength {
  private kind: keyof typeof TEXTS = 'secret';

  constructor(private readonly el: StrengthElements) {}

  /** Usernames show the number of combinations only, without rating nor zxcvbn estimate. */
  setKind(kind: 'secret' | 'username'): void {
    this.kind = kind;
    this.el.entropyTitle.textContent = t(TEXTS[kind].title);
    this.el.entropyHelp.textContent = t(TEXTS[kind].help);
    this.el.estimate.hidden = kind === 'username';
  }

  setEntropy(bits: number | null): void {
    const { entropyValue, entropyMeter } = this.el;
    if (bits === null) {
      entropyValue.textContent = '–';
      entropyMeter.style.setProperty('--value', '0');
      entropyMeter.removeAttribute('data-level');
      return;
    }
    if (this.kind === 'username') {
      entropyValue.textContent = `≈ ${formatCombinations(bits)} (${formatBits(bits)} bits)`;
      entropyMeter.style.setProperty('--value', String(Math.min(bits / 64, 1)));
      entropyMeter.removeAttribute('data-level'); // Neutral colour: not a strength.
      return;
    }
    const level = rateEntropy(bits);
    entropyValue.textContent = t('entropy.value', {
      bits: formatBits(bits),
      level: t(`entropy.level.${level}`),
    });
    entropyMeter.style.setProperty('--value', String(Math.min(bits / ENTROPY_SCALE_MAX, 1)));
    entropyMeter.dataset.level = level;
  }

  setPending(): void {
    this.el.strengthLabel.textContent = t('strength.pending');
    this.el.segments.removeAttribute('data-score');
    this.el.detail.textContent = t('strength.pendingDetail');
    this.el.feedback.hidden = true;
  }

  setUnavailable(): void {
    this.el.strengthLabel.textContent = '–';
    this.el.segments.removeAttribute('data-score');
    this.el.detail.textContent = t('strength.unavailable');
    this.el.feedback.hidden = true;
  }

  clear(): void {
    this.el.strengthLabel.textContent = '–';
    this.el.segments.removeAttribute('data-score');
    this.el.detail.textContent = t('strength.empty');
    this.el.feedback.replaceChildren();
    this.el.feedback.hidden = true;
  }

  setReport(report: StrengthReport): void {
    const { strengthLabel, segments, detail, feedback } = this.el;
    strengthLabel.textContent = `${t(`score.${report.score}`)} (${report.score}/4)`;
    segments.dataset.score = String(report.score);
    const exponent = document.createElement('sup');
    exponent.textContent = String(Math.round(report.guessesLog10));
    detail.replaceChildren(
      t('strength.guessesBefore'),
      exponent,
      t('strength.guessesAfter', { time: report.crackTimeDisplay }),
    );
    const items = [report.warning, ...report.suggestions].filter(
      (text): text is string => typeof text === 'string' && text.length > 0,
    );
    feedback.replaceChildren(
      ...items.map((text) => {
        const li = document.createElement('li');
        li.textContent = text;
        return li;
      }),
    );
    feedback.hidden = items.length === 0;
  }
}
