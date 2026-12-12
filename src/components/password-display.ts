/**
 * Central display of the generated secret.
 *
 * - The value lives only in this object's private field and in the DOM while it
 *   is visible. Regeneration replaces it; clearing drops every reference held by
 *   the application (JavaScript offers no guaranteed memory wiping).
 * - Masking only changes what is drawn: the value itself is untouched. It is a
 *   protection against shoulder surfing, not against scripts or screenshots.
 * - Characters are rendered with textContent only (no HTML injection).
 */
import { setIcon } from './icons';

const MASK_CHAR = '•';

function classify(char: string): string {
  if (/[0-9]/.test(char)) return 'ch-digit';
  if (/[\p{L}]/u.test(char)) return 'ch-letter';
  return 'ch-symbol';
}

import { t } from '../i18n';

export type ValueKind = 'password' | 'username';

export class PasswordDisplay {
  #value = '';
  #masked = false;
  #kind: ValueKind = 'password';

  constructor(
    private readonly output: HTMLOutputElement,
    private readonly toggleButton: HTMLButtonElement,
    private readonly dependentButtons: readonly HTMLButtonElement[],
  ) {}

  get value(): string {
    return this.#value;
  }

  get masked(): boolean {
    return this.#masked;
  }

  setValue(value: string): void {
    this.#value = value;
    this.render();
  }

  clear(): void {
    this.#value = '';
    this.render();
  }

  setMasked(masked: boolean): void {
    this.#masked = masked;
    this.render();
  }

  toggleMasked(): void {
    this.setMasked(!this.#masked);
  }

  setKind(kind: ValueKind): void {
    this.#kind = kind;
    this.render();
  }

  private render(): void {
    const chars = Array.from(this.#value);
    const empty = chars.length === 0;
    this.output.dataset.state = empty ? 'empty' : this.#masked ? 'masked' : 'visible';

    const kind = this.#kind;
    if (empty) {
      this.output.textContent = t(`display.empty.${kind}`);
      this.output.setAttribute('aria-label', t(`display.emptyLabel.${kind}`));
    } else if (this.#masked) {
      this.output.textContent = MASK_CHAR.repeat(chars.length);
      this.output.setAttribute('aria-label', t(`display.masked.${kind}`, { count: chars.length }));
    } else {
      const fragment = document.createDocumentFragment();
      for (const char of chars) {
        const span = document.createElement('span');
        span.className = classify(char);
        span.textContent = char;
        fragment.append(span);
        // Line-break opportunity after separators and symbols (keeps words whole).
        if (span.className === 'ch-symbol') fragment.append(document.createElement('wbr'));
      }
      this.output.replaceChildren(fragment);
      this.output.setAttribute('aria-label', t(`display.generated.${kind}`));
    }

    this.toggleButton.setAttribute('aria-pressed', String(this.#masked));
    this.toggleButton.setAttribute(
      'aria-label',
      t(this.#masked ? `display.show.${kind}` : `display.hide.${kind}`),
    );
    this.toggleButton.title = t(this.#masked ? 'action.show' : 'action.hide');
    const icon = this.toggleButton.querySelector('.icon');
    if (icon) setIcon(icon, this.#masked ? 'eye' : 'eye-off');

    this.toggleButton.disabled = empty;
    for (const button of this.dependentButtons) button.disabled = empty;
  }
}
