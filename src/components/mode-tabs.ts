/**
 * Generation mode selector, following the WAI-ARIA tabs pattern (roving
 * tabindex, arrow keys, Home/End, automatic activation).
 */
import { GENERATOR_MODES, type GeneratorMode } from '../types/generator';

export class ModeTabs {
  private readonly tabs: HTMLButtonElement[];

  constructor(
    root: HTMLElement,
    private mode: GeneratorMode,
    private readonly onSelect: (mode: GeneratorMode) => void,
  ) {
    this.tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    for (const tab of this.tabs) {
      tab.addEventListener('click', () => {
        this.select(tab.dataset.mode);
      });
    }
    root.addEventListener('keydown', (event) => {
      const index = this.tabs.findIndex((tab) => tab === document.activeElement);
      if (index < 0) return;
      let next: number;
      if (event.key === 'ArrowRight') next = (index + 1) % this.tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + this.tabs.length) % this.tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = this.tabs.length - 1;
      else return;
      event.preventDefault();
      const tab = this.tabs[next];
      tab?.focus();
      this.select(tab?.dataset.mode);
    });
    this.render();
  }

  setMode(mode: GeneratorMode): void {
    this.mode = mode;
    this.render();
  }

  private select(value: string | undefined): void {
    const mode = GENERATOR_MODES.find((m) => m === value);
    if (!mode || mode === this.mode) return;
    this.mode = mode;
    this.render();
    this.onSelect(mode);
  }

  private render(): void {
    for (const tab of this.tabs) {
      const selected = tab.dataset.mode === this.mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panelId = tab.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) panel.hidden = !selected;
    }
  }
}
