/// <reference lib="webworker" />
/**
 * Runs zxcvbn-ts off the main thread to keep the interface responsive (INP).
 * The password only travels through postMessage within the page: no network,
 * no storage, no logging.
 */
import { createStrengthEstimator, type StrengthReport } from '../core/strength-estimator';
import { isLocale, type Locale } from '../i18n';

export interface StrengthRequest {
  readonly id: number;
  readonly password: string;
  readonly locale: Locale;
}

export type StrengthResponse =
  | { readonly id: number; readonly ok: true; readonly report: StrengthReport }
  | { readonly id: number; readonly ok: false };

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.addEventListener('message', (event: MessageEvent<StrengthRequest>) => {
  const { id, password, locale } = event.data;
  createStrengthEstimator(isLocale(locale) ? locale : 'fr')
    .then((estimator) => {
      scope.postMessage({
        id,
        ok: true,
        report: estimator.estimate(password),
      } satisfies StrengthResponse);
    })
    .catch(() => {
      scope.postMessage({ id, ok: false } satisfies StrengthResponse);
    });
});
