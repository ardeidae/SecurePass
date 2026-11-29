/**
 * Shows the character pool actually used by the random mode, after exclusions
 * and deduplication, so that the effect of every option is visible.
 */
import type { PoolSummary } from '../core/password-generator';
import { t } from '../i18n';
import type { Result } from '../types/generator';

export function formatPoolSummary(pool: PoolSummary): string {
  const details = pool.categories
    .map((c) => `${c.chars.length} ${t(`pool.short.${c.id}`)}`)
    .join(' · ');
  return t('pool.summary', { size: pool.size, details });
}

export class CharacterPool {
  constructor(
    private readonly summary: HTMLElement,
    private readonly chars: HTMLElement,
  ) {}

  render(result: Result<PoolSummary>): void {
    if (!result.ok) {
      this.summary.textContent = t('pool.none');
      this.chars.textContent = '';
      return;
    }
    this.summary.textContent = formatPoolSummary(result.value);
    this.chars.textContent = result.value.categories.flatMap((c) => c.chars).join('');
  }
}
