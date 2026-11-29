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

export class PasswordStrength {
  constructor(private readonly el: StrengthElements) {}

  setEntropy(bits: number | null): void {
    const { entropyValue, entropyMeter } = this.el;
    if (bits === null) {
      entropyValue.textContent = '–';
      entropyMeter.style.setProperty('--value', '0');
      entropyMeter.removeAttribute('data-level');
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
