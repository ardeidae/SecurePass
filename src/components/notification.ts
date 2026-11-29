/**
 * Accessible toast notifications, announced through a polite live region.
 * Messages never contain secrets.
 */
export interface NotifyOptions {
  readonly tone?: 'success' | 'error' | 'info';
  readonly durationMs?: number;
  readonly action?: { readonly label: string; readonly onClick: () => void };
}

export class Notifier {
  private timer: number | undefined;

  constructor(private readonly region: HTMLElement) {}

  notify(message: string, options: NotifyOptions = {}): void {
    const { tone = 'info', durationMs = 3500, action } = options;
    window.clearTimeout(this.timer);
    const toast = document.createElement('div');
    toast.className = `toast toast-${tone}`;
    const text = document.createElement('span');
    text.textContent = message;
    toast.append(text);
    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'toast-action';
      button.textContent = action.label;
      button.addEventListener('click', () => {
        action.onClick();
        this.dismiss();
      });
      toast.append(button);
    }
    this.region.replaceChildren(toast);
    if (!action)
      this.timer = window.setTimeout(() => {
        this.dismiss();
      }, durationMs);
  }

  dismiss(): void {
    window.clearTimeout(this.timer);
    this.region.replaceChildren();
  }
}
