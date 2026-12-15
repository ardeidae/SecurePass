import type { StrengthReport } from '../core/strength-estimator';
import type { StrengthRequest, StrengthResponse } from '../workers/strength.worker';
import { getLocale } from '../i18n';

/** Resolves once the page has loaded and the main thread is idle. */
function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    const idle = (): void => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(
          () => {
            resolve();
          },
          { timeout: 1500 },
        );
      } else {
        setTimeout(resolve, 200); // Safari < 18 has no requestIdleCallback.
      }
    };
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
  });
}

/**
 * Client for the strength worker. Only the latest request is honoured, so the
 * displayed estimate always matches the displayed password.
 */
export class StrengthService {
  /** The worker (and its large dictionaries) is started only after the page is interactive. */
  private readonly ready = whenIdle();
  private worker: Worker | null = null;
  private lastId = 0;
  private readonly pending = new Map<number, (report: StrengthReport | null) => void>();

  private getWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('../workers/strength.worker.ts', import.meta.url), {
        type: 'module',
        name: 'strength',
      });
      this.worker.addEventListener('message', (event: MessageEvent<StrengthResponse>) => {
        const { id } = event.data;
        const resolve = this.pending.get(id);
        this.pending.delete(id);
        resolve?.(event.data.ok ? event.data.report : null);
      });
      this.worker.addEventListener('error', () => {
        for (const resolve of this.pending.values()) resolve(null);
        this.pending.clear();
      });
    }
    return this.worker;
  }

  /** Resolves with the report, or null if the request was superseded or failed. */
  estimate(password: string): Promise<StrengthReport | null> {
    const id = ++this.lastId;
    // Drop superseded requests.
    for (const [pendingId, resolve] of this.pending) {
      resolve(null);
      this.pending.delete(pendingId);
    }
    return new Promise((resolve) => {
      this.pending.set(id, (report) => {
        resolve(id === this.lastId ? report : null);
      });
      void this.ready.then(() => {
        if (id !== this.lastId) return; // Superseded while waiting.
        this.getWorker().postMessage({
          id,
          password,
          locale: getLocale(),
        } satisfies StrengthRequest);
      });
    });
  }
}
