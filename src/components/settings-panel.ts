/**
 * Two-way binding between the settings form and the Settings object.
 *
 * Controls declare the setting they edit with `data-setting="section.field"`, and
 * optionally the boolean they depend on with `data-depends="section.flag"`.
 * Groups shown only when a boolean is true (or false) use `data-show-if` (`data-hide-if`).
 * Values typed by the user are untrusted: numbers are clamped to the control's
 * bounds, and the core engine validates everything again before generating.
 */
import type { Settings } from '../types/settings';

type Control = HTMLInputElement | HTMLSelectElement;
type ChangeListener = (settings: Settings, path: string) => void;

const SEPARATOR_PRESETS = ['-', '_', '.', ' ', ''];

function getPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, key) => {
    if (typeof node === 'object' && node !== null && Object.hasOwn(node, key)) {
      return (node as Record<string, unknown>)[key];
    }
    return undefined;
  }, source);
}

function setPath(target: Settings, path: string, value: unknown): Settings {
  const clone = structuredClone(target);
  const keys = path.split('.');
  const last = keys.pop();
  if (last === undefined) return clone;
  let node = clone as unknown as Record<string, unknown>;
  for (const key of keys) {
    const child = node[key];
    if (typeof child !== 'object' || child === null) return clone;
    node = child as Record<string, unknown>;
  }
  if (!Object.hasOwn(node, last)) return clone; // Never create unknown fields.
  node[last] = value;
  return clone;
}

function isControl(element: EventTarget | null): element is Control {
  return element instanceof HTMLInputElement || element instanceof HTMLSelectElement;
}

export class SettingsPanel {
  private settings: Settings;
  private readonly controls: Control[];
  private readonly conditionals: HTMLElement[];
  private readonly separatorPreset: HTMLSelectElement | null;
  private readonly separatorCustomField: HTMLElement | null;

  constructor(
    private readonly root: HTMLElement,
    initial: Settings,
    private readonly onChange: ChangeListener,
  ) {
    this.settings = initial;
    this.controls = [...root.querySelectorAll<Control>('[data-setting]')];
    this.conditionals = [...root.querySelectorAll<HTMLElement>('[data-show-if], [data-hide-if]')];
    this.separatorPreset = root.querySelector('#passphrase-separator-preset');
    this.separatorCustomField = root.querySelector('#passphrase-separator-custom-field');
    root.addEventListener('input', (event) => {
      this.handle(event.target, false);
    });
    root.addEventListener('change', (event) => {
      this.handle(event.target, true);
    });
    this.separatorPreset?.addEventListener('change', () => {
      this.handleSeparatorPreset();
    });
    this.render();
  }

  setSettings(settings: Settings): void {
    this.settings = settings;
    this.render();
  }

  private readValue(control: Control, committed: boolean): { valid: boolean; value: unknown } {
    if (control instanceof HTMLInputElement && control.type === 'checkbox') {
      return { valid: true, value: control.checked };
    }
    if (
      control instanceof HTMLInputElement &&
      (control.type === 'number' || control.type === 'range')
    ) {
      const min = Number(control.min);
      const max = Number(control.max);
      const raw = control.valueAsNumber;
      if (!committed) {
        // While typing, only accept complete values within bounds.
        const valid = Number.isInteger(raw) && raw >= min && raw <= max;
        return { valid, value: raw };
      }
      const current = getPath(this.settings, control.dataset.setting ?? '');
      const fallback = typeof current === 'number' ? current : min;
      const value = Number.isFinite(raw) ? Math.min(max, Math.max(min, Math.round(raw))) : fallback;
      return { valid: true, value };
    }
    return { valid: true, value: control.value };
  }

  private handle(target: EventTarget | null, committed: boolean): void {
    if (!isControl(target) || target.dataset.setting === undefined) return;
    if (target instanceof HTMLSelectElement && !committed) return;
    const path = target.dataset.setting;
    const { valid, value } = this.readValue(target, committed);
    if (!valid) return;
    if (getPath(this.settings, path) === value && !committed) return;
    this.settings = setPath(this.settings, path, value);
    this.render(committed ? undefined : target);
    this.onChange(this.settings, path);
  }

  private handleSeparatorPreset(): void {
    if (!this.separatorPreset) return;
    const choice = this.separatorPreset.value;
    if (choice === 'custom') {
      if (this.separatorCustomField) this.separatorCustomField.hidden = false;
      this.root.querySelector<HTMLInputElement>('#passphrase-separator')?.focus();
      return;
    }
    this.settings = setPath(this.settings, 'passphrase.separator', choice);
    this.render();
    this.onChange(this.settings, 'passphrase.separator');
  }

  /** Writes the settings into the controls. `skip` is the control being edited. */
  private render(skip?: Control): void {
    for (const control of this.controls) {
      const path = control.dataset.setting ?? '';
      const value = getPath(this.settings, path);
      if (control !== skip) {
        if (control instanceof HTMLInputElement && control.type === 'checkbox') {
          control.checked = value === true;
        } else if (typeof value === 'string' || typeof value === 'number') {
          if (control.value !== String(value)) control.value = String(value);
        }
      }
      const depends = control.dataset.depends;
      if (depends) control.disabled = getPath(this.settings, depends) !== true;
    }

    for (const element of this.conditionals) {
      const { showIf, hideIf } = element.dataset;
      if (showIf !== undefined) element.hidden = getPath(this.settings, showIf) !== true;
      else if (hideIf !== undefined) element.hidden = getPath(this.settings, hideIf) === true;
    }

    if (this.separatorPreset && this.separatorCustomField) {
      const separator = this.settings.passphrase.separator;
      const isPreset = SEPARATOR_PRESETS.includes(separator);
      const customOpen =
        this.separatorPreset.value === 'custom' && !this.separatorCustomField.hidden;
      if (isPreset && !customOpen) {
        this.separatorPreset.value = separator;
        this.separatorCustomField.hidden = true;
      } else {
        this.separatorPreset.value = 'custom';
        this.separatorCustomField.hidden = false;
      }
    }
  }
}
