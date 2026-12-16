/**
 * Application entry point: wires the DOM-free core engine to the interface.
 */
import '../styles/main.css';
import { installTrustedTypesPolicy } from '../services/trusted-types';
import { hydrateIcons, setIcon } from '../components/icons';
import { Notifier } from '../components/notification';
import { PasswordDisplay } from '../components/password-display';
import { PasswordStrength } from '../components/password-strength';
import { SettingsPanel } from '../components/settings-panel';
import { ModeTabs } from '../components/mode-tabs';
import {
  analyzeRandomConfig,
  describeRandomPool,
  generateRandomPassword,
} from '../core/password-generator';
import { CharacterPool } from '../components/character-pool';
import { analyzePassphraseConfig, generatePassphrase } from '../core/passphrase-generator';
import { analyzePronounceableConfig, generatePronounceable } from '../core/pronounceable-generator';
import { analyzeUsernameConfig, generateUsername } from '../core/username-generator';
import { copyToClipboard } from '../services/clipboard';
import { loadSettings, resetSettings, saveSettings } from '../services/settings-storage';
import { StrengthService } from '../services/strength';
import { applyTheme } from '../services/theme';
import { loadWordlist } from '../services/wordlists';
import { registerServiceWorker } from '../services/service-worker';
import { InstallService } from '../services/install';
import type { ConfigAnalysis, GenerationResult, GeneratorMode, Result } from '../types/generator';
import { getLocale, isLocale, loadLocale, setLocale, t, type Locale } from '../i18n';
import { applyStaticTranslations } from '../i18n/dom';
import type { Settings, ThemePreference } from '../types/settings';
import { effectiveRandomOptions } from './options';

/** Language names, each written in its own language. */
const LOCALE_NAMES: Record<Locale, string> = { fr: 'Français', en: 'English' };

installTrustedTypesPolicy();
// Created early: `beforeinstallprompt` may fire before the interface is ready.
const installService = new InstallService();

/** Typed querySelector that fails loudly if the markup and the code diverge. */
function $<T extends HTMLElement = HTMLElement>(
  selector: string,
  type: abstract new () => T = HTMLElement as unknown as abstract new () => T,
): T {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`Element not found: ${selector}`);
  return element;
}

class App {
  private settings: Settings = loadSettings();
  private readonly notifier = new Notifier($('#toast-region'));
  private readonly strengthService = new StrengthService();
  private readonly display: PasswordDisplay;
  private readonly strength: PasswordStrength;
  private readonly tabs: ModeTabs;
  private readonly panel: SettingsPanel;
  private readonly pool = new CharacterPool($('#random-pool-summary'), $('#random-pool-chars'));
  private generation = 0;
  private saveTimer: number | undefined;
  private copyResetTimer: number | undefined;

  constructor() {
    // The catalogue was loaded by start(); if it could not be, the page stays in French.
    if (!setLocale(this.settings.locale)) this.settings = { ...this.settings, locale: getLocale() };
    applyStaticTranslations();
    document.documentElement.classList.remove('i18n-pending');
    hydrateIcons();
    applyTheme(this.settings.theme);

    this.display = new PasswordDisplay(
      $('#secret-output', HTMLOutputElement),
      $('#toggle-visibility', HTMLButtonElement),
      [$('#copy-secret', HTMLButtonElement), $('#clear-secret', HTMLButtonElement)],
    );
    this.display.setMasked(this.settings.maskByDefault);

    this.strength = new PasswordStrength({
      entropyTitle: $('#entropy-title'),
      entropyHelp: $('#entropy-help'),
      estimate: $('#strength-estimate'),
      entropyValue: $('#entropy-value'),
      entropyMeter: $('#entropy-meter'),
      strengthLabel: $('#strength-label'),
      segments: $('#strength-segments'),
      detail: $('#strength-detail'),
      feedback: $('#strength-feedback', HTMLUListElement),
    });

    this.tabs = new ModeTabs($('.mode-tabs'), this.settings.mode, (mode) => {
      this.update({ ...this.settings, mode }, true);
      void this.generate();
    });

    this.panel = new SettingsPanel($('.settings-card'), this.settings, (settings, path) => {
      this.update(settings);
      if (path === 'maskByDefault') return;
      void this.generate();
    });

    this.bindActions();
    this.renderLocale();
    this.renderTheme();
    this.renderModeNote();
    this.renderPool();
    void this.generate();

    registerServiceWorker((activate) => {
      this.notifier.notify(t('toast.update'), {
        action: { label: t('toast.updateAction'), onClick: activate },
      });
    });
  }

  /**
   * Single place where the settings change. `syncPanel` must be true when the
   * change does not come from the settings panel, so that it never keeps a stale copy.
   */
  private update(settings: Settings, syncPanel = false): void {
    this.settings = settings;
    if (syncPanel) this.panel.setSettings(settings);
    this.renderModeNote();
    this.renderPool();
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => saveSettings(this.settings), 250);
  }

  private bindActions(): void {
    $('#regenerate').addEventListener('click', () => {
      void this.generate(true);
    });
    $('#toggle-visibility').addEventListener('click', () => {
      this.display.toggleMasked();
    });
    $('#clear-secret').addEventListener('click', () => {
      this.generation++; // Cancels any pending generation.
      this.display.clear();
      this.strength.setEntropy(null);
      this.strength.clear();
      this.notifier.notify(t(`toast.cleared.${this.valueKind()}`));
    });
    $('#copy-secret').addEventListener('click', () => {
      void this.copy();
    });
    $('#reset-settings').addEventListener('click', () => {
      void this.reset();
    });

    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-value]')) {
      button.addEventListener('click', () => {
        this.setTheme(button.dataset.themeValue as ThemePreference);
      });
    }
    $('.theme-switch').addEventListener('keydown', (event) => {
      const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-theme-value]')];
      const index = buttons.findIndex((b) => b === document.activeElement);
      if (index < 0) return;
      const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
      const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
      const delta = forward ? 1 : backward ? -1 : 0;
      if (delta === 0) return;
      event.preventDefault();
      const next = buttons[(index + delta + buttons.length) % buttons.length];
      next?.focus();
      if (next?.dataset.themeValue) this.setTheme(next.dataset.themeValue as ThemePreference);
    });

    window.matchMedia('(max-width: 420px)').addEventListener('change', () => {
      this.renderLocale();
    });
    const localeSelect = $('#locale-select', HTMLSelectElement);
    localeSelect.addEventListener('change', () => {
      const locale = localeSelect.value;
      if (!isLocale(locale)) return;
      void this.changeLocale(locale).then((changed) => {
        if (changed) this.update(this.settings, true);
      });
    });

    this.bindInstall();

    const dialog = $('#privacy-dialog', HTMLDialogElement);
    $('#privacy-open').addEventListener('click', () => {
      dialog.showModal();
    });
    $('#privacy-close').addEventListener('click', () => {
      dialog.close();
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close(); // Click on the backdrop.
    });
  }

  private bindInstall(): void {
    const button = $('#install-open', HTMLButtonElement);
    const iosDialog = $('#ios-install-dialog', HTMLDialogElement);
    this.renderInstallButton = () => {
      const mode = installService.mode;
      button.hidden = mode === 'none';
      if (mode === 'ios') {
        button.setAttribute('aria-haspopup', 'dialog');
        button.title = t('install.titleIos');
      } else {
        button.removeAttribute('aria-haspopup');
        button.title = t('install.title');
      }
    };
    installService.onChange(() => {
      this.renderInstallButton();
    });
    button.addEventListener('click', () => {
      if (installService.mode === 'ios') {
        iosDialog.showModal();
        return;
      }
      void installService.prompt().then((accepted) => {
        if (accepted) this.notifier.notify(t('toast.installed'), { tone: 'success' });
      });
    });
    $('#ios-install-close').addEventListener('click', () => {
      iosDialog.close();
    });
    iosDialog.addEventListener('click', (event) => {
      if (event.target === iosDialog) iosDialog.close();
    });
  }

  /** Every preference is reset (theme and language included) and the stored entry is removed. */
  private async reset(): Promise<void> {
    window.clearTimeout(this.saveTimer);
    this.settings = resetSettings();
    applyTheme(this.settings.theme);
    this.renderTheme();
    await this.changeLocale(this.settings.locale);
    this.panel.setSettings(this.settings);
    this.tabs.setMode(this.settings.mode);
    this.display.setMasked(this.settings.maskByDefault);
    this.renderModeNote();
    this.renderPool();
    void this.generate();
    this.notifier.notify(t('toast.reset'), { tone: 'success' });
  }

  private renderInstallButton: () => void = () => undefined;

  private valueKind(): 'password' | 'username' {
    return this.settings.mode === 'username' ? 'username' : 'password';
  }

  /**
   * Switches the interface language. Every text is translated in place: the
   * displayed value is kept (not regenerated), its messages are recomputed.
   */
  private async changeLocale(locale: Locale): Promise<boolean> {
    try {
      await loadLocale(locale);
    } catch {
      // Catalogue unavailable (offline before it was cached): keep the current language.
    }
    if (!setLocale(locale)) {
      this.settings = { ...this.settings, locale: getLocale() };
      this.renderLocale();
      return false;
    }
    this.settings = { ...this.settings, locale };
    applyStaticTranslations();
    this.renderLocale();
    this.renderInstallButton();
    this.renderValueKind();
    this.renderModeNote();
    this.renderPool();
    void this.refreshMessages();
    return true;
  }

  private renderLocale(): void {
    const select = $('#locale-select', HTMLSelectElement);
    select.value = this.settings.locale;
    // Each language is written in itself; small screens show its code to save room.
    const compact = window.matchMedia('(max-width: 420px)').matches;
    for (const option of select.options) {
      const name = LOCALE_NAMES[option.value as Locale];
      option.textContent = compact ? option.value.toUpperCase() : name;
      option.title = name;
    }
    // One manifest per language: the app is installed with the name of the chosen language.
    const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const href = manifest?.getAttribute('href');
    if (manifest && href) {
      const file =
        this.settings.locale === 'en' ? 'manifest.en.webmanifest' : 'manifest.webmanifest';
      manifest.setAttribute('href', href.replace(/manifest(\.en)?\.webmanifest$/, file));
    }
  }

  private analyze(): Promise<Result<ConfigAnalysis>> | Result<ConfigAnalysis> {
    switch (this.settings.mode) {
      case 'random':
        return this.settings.pronounceable.enabled
          ? analyzePronounceableConfig(this.settings.pronounceable)
          : analyzeRandomConfig(effectiveRandomOptions(this.settings.random));
      case 'passphrase':
        return loadWordlist(this.settings.passphrase.language).then((words) =>
          analyzePassphraseConfig(this.settings.passphrase, words),
        );
      case 'username':
        return loadWordlist(this.settings.username.language).then((words) =>
          analyzeUsernameConfig(this.settings.username, words),
        );
    }
  }

  /** Re-renders errors, warnings, entropy and the strength estimate of the current value. */
  private async refreshMessages(): Promise<void> {
    const id = ++this.generation;
    const value = this.display.value;
    let result: Result<ConfigAnalysis>;
    try {
      result = await this.analyze();
    } catch {
      result = { ok: false, errors: [t('errors.generation')] };
    }
    if (id !== this.generation) return;
    if (!result.ok) {
      this.renderErrors(result.errors);
      return;
    }
    this.renderWarnings(result.value.warnings);
    if (value === '') {
      this.strength.setEntropy(null);
      this.strength.clear();
      return;
    }
    this.strength.setEntropy(result.value.entropyBits);
    if (this.valueKind() === 'username') return;
    this.strength.setPending();
    const report = await this.strengthService.estimate(value);
    if (id !== this.generation) return;
    if (report) this.strength.setReport(report);
    else this.strength.setUnavailable();
  }

  private renderErrors(errors: readonly string[]): void {
    const errorBox = $('#config-errors');
    // Never keep a value that does not match the current constraints.
    this.display.clear();
    this.strength.setEntropy(null);
    this.strength.clear();
    const title = document.createElement('strong');
    title.textContent = t('errors.title');
    const list = document.createElement('ul');
    list.append(
      ...errors.map((message) => {
        const li = document.createElement('li');
        li.textContent = message;
        return li;
      }),
    );
    errorBox.replaceChildren(title, list);
    errorBox.hidden = false;
    $('#config-warnings').hidden = true;
  }

  private renderWarnings(warnings: readonly string[]): void {
    const errorBox = $('#config-errors');
    const warningBox = $('#config-warnings', HTMLUListElement);
    errorBox.hidden = true;
    errorBox.replaceChildren();
    warningBox.replaceChildren(
      ...warnings.map((message) => {
        const li = document.createElement('li');
        li.textContent = message;
        return li;
      }),
    );
    warningBox.hidden = warnings.length === 0;
  }

  private setTheme(theme: ThemePreference): void {
    if (!['light', 'dark', 'auto'].includes(theme)) return;
    applyTheme(theme);
    this.update({ ...this.settings, theme }, true);
    this.renderTheme();
  }

  private renderTheme(): void {
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-value]')) {
      const selected = button.dataset.themeValue === this.settings.theme;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
  }

  private renderPool(): void {
    this.pool.render(describeRandomPool(effectiveRandomOptions(this.settings.random)));
  }

  private renderModeNote(): void {
    $('#pronounceable-note').hidden = !(
      this.settings.mode === 'random' && this.settings.pronounceable.enabled
    );
  }

  /**
   * Labels of the result (password or username). Applied with the value of the new
   * mode, so that they never describe the value of the previous one.
   */
  private renderValueKind(): void {
    const kind = this.valueKind();
    this.display.setKind(kind);
    this.strength.setKind(kind === 'username' ? 'username' : 'secret');
    $('#clear-secret').setAttribute('aria-label', t(`display.clear.${kind}`));
  }

  private async run(mode: GeneratorMode): Promise<Result<GenerationResult>> {
    switch (mode) {
      case 'random':
        return this.settings.pronounceable.enabled
          ? generatePronounceable(this.settings.pronounceable)
          : generateRandomPassword(effectiveRandomOptions(this.settings.random));
      case 'passphrase': {
        const words = await loadWordlist(this.settings.passphrase.language);
        return generatePassphrase(this.settings.passphrase, words);
      }
      case 'username': {
        const words = await loadWordlist(this.settings.username.language);
        return generateUsername(this.settings.username, words);
      }
    }
  }

  private async generate(announce = false): Promise<void> {
    const id = ++this.generation;
    let result: Result<GenerationResult>;
    try {
      result = await this.run(this.settings.mode);
    } catch {
      result = { ok: false, errors: [t('errors.generation')] };
    }
    if (id !== this.generation) return; // Superseded by a newer request.
    this.renderValueKind();

    if (!result.ok) {
      this.renderErrors(result.errors);
      return;
    }
    const { value, entropyBits, warnings } = result.value;
    this.renderWarnings(warnings);

    this.display.setValue(value);
    this.strength.setEntropy(entropyBits);
    if (announce) this.notifier.notify(t(`toast.generated.${this.valueKind()}`));
    // A username is not a secret: no strength estimate (and it is never sent to the worker).
    if (this.valueKind() === 'username') return;
    this.strength.setPending();

    const report = await this.strengthService.estimate(value);
    if (id !== this.generation) return;
    if (report) this.strength.setReport(report);
    else this.strength.setUnavailable();
  }

  private async copy(): Promise<void> {
    const button = $('#copy-secret', HTMLButtonElement);
    const label = button.querySelector('.button-label');
    const icon = button.querySelector('.icon');
    const copied = await copyToClipboard(this.display.value);
    if (!copied) {
      this.notifier.notify(t('toast.copyFailed'), { tone: 'error' });
      return;
    }
    this.notifier.notify(t('toast.copied'), { tone: 'success' });
    button.dataset.copied = 'true';
    if (label) label.textContent = t('action.copied');
    if (icon) setIcon(icon, 'check');
    window.clearTimeout(this.copyResetTimer);
    this.copyResetTimer = window.setTimeout(() => {
      delete button.dataset.copied;
      if (label) label.textContent = t('action.copy');
      if (icon) setIcon(icon, 'copy');
    }, 2000);
  }
}

/** Loads the catalogue of the saved (or browser) language, then starts the application. */
async function start(): Promise<void> {
  try {
    await loadLocale(loadSettings().locale);
  } catch {
    // Catalogue unavailable: the application starts in French.
  }
  new App();
}

void start();
