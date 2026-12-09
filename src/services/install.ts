/**
 * PWA installation support.
 *
 * - Chromium browsers (Chrome, Edge, Android…) fire `beforeinstallprompt`: the
 *   event is kept and replayed when the user clicks "Installer".
 * - iOS / iPadOS offer no programmatic installation: the user is shown how to use
 *   Share → "Sur l'écran d'accueil".
 * - Nothing is shown once the application runs installed (standalone).
 */

/** Chromium-only event, not in the DOM typings. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallMode = 'prompt' | 'ios' | 'none';

export interface EnvironmentInfo {
  readonly userAgent: string;
  readonly platform: string;
  readonly maxTouchPoints: number;
}

/** iPhone, iPod and iPad, including iPadOS which reports itself as a Mac. */
export function isIos({ userAgent, platform, maxTouchPoints }: EnvironmentInfo): boolean {
  if (/iPad|iPhone|iPod/.test(userAgent)) return true;
  return platform === 'MacIntel' && maxTouchPoints > 1;
}

export function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

export class InstallService {
  private deferred: BeforeInstallPromptEvent | null = null;
  private listener: ((mode: InstallMode) => void) | null = null;

  constructor() {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault(); // Keep the browser's mini-infobar from appearing; we offer a button.
      this.deferred = event as BeforeInstallPromptEvent;
      this.emit();
    });
    window.addEventListener('appinstalled', () => {
      this.deferred = null;
      this.emit();
    });
  }

  get mode(): InstallMode {
    if (isStandalone()) return 'none';
    if (this.deferred) return 'prompt';
    const env = {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      maxTouchPoints: navigator.maxTouchPoints,
    };
    return isIos(env) ? 'ios' : 'none';
  }

  onChange(listener: (mode: InstallMode) => void): void {
    this.listener = listener;
    this.emit();
  }

  /** Shows the browser's installation prompt. Resolves to true if accepted. */
  async prompt(): Promise<boolean> {
    const event = this.deferred;
    if (!event) return false;
    this.deferred = null; // The event can only be used once.
    await event.prompt();
    const { outcome } = await event.userChoice;
    this.emit();
    return outcome === 'accepted';
  }

  private emit(): void {
    this.listener?.(this.mode);
  }
}
