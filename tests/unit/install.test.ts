// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InstallService, isIos } from '../../src/services/install';

const UA = {
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  ipadosDesktop:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  chromeIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  android:
    'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  windows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
};

describe('isIos', () => {
  it('detects iPhone, iPad and iOS browsers other than Safari', () => {
    expect(isIos({ userAgent: UA.iphone, platform: 'iPhone', maxTouchPoints: 5 })).toBe(true);
    expect(isIos({ userAgent: UA.ipad, platform: 'iPad', maxTouchPoints: 5 })).toBe(true);
    expect(isIos({ userAgent: UA.chromeIos, platform: 'iPhone', maxTouchPoints: 5 })).toBe(true);
  });

  it('detects iPadOS, which reports itself as a Mac with a touch screen', () => {
    expect(isIos({ userAgent: UA.ipadosDesktop, platform: 'MacIntel', maxTouchPoints: 5 })).toBe(
      true,
    );
  });

  it('does not flag desktop Macs, Android or Windows', () => {
    expect(isIos({ userAgent: UA.ipadosDesktop, platform: 'MacIntel', maxTouchPoints: 0 })).toBe(
      false,
    );
    expect(isIos({ userAgent: UA.android, platform: 'Linux armv8l', maxTouchPoints: 5 })).toBe(
      false,
    );
    expect(isIos({ userAgent: UA.windows, platform: 'Win32', maxTouchPoints: 0 })).toBe(false);
  });
});

describe('InstallService', () => {
  let standalone = false;

  beforeEach(() => {
    standalone = false;
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(display-mode: standalone)' && standalone,
      media: query,
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function fakePrompt(outcome: 'accepted' | 'dismissed') {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: string; platform: string }>;
    };
    const prompt = vi.fn(() => Promise.resolve());
    Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome, platform: 'web' }) });
    return { event, prompt };
  }

  it('offers nothing by default on a desktop browser', () => {
    expect(new InstallService().mode).toBe('none');
  });

  it('keeps the browser prompt and replays it on demand', async () => {
    const service = new InstallService();
    const modes: string[] = [];
    service.onChange((mode) => modes.push(mode));
    const { event, prompt } = fakePrompt('accepted');
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(service.mode).toBe('prompt');
    await expect(service.prompt()).resolves.toBe(true);
    expect(prompt).toHaveBeenCalledOnce();
    // The event can only be used once.
    expect(service.mode).toBe('none');
    await expect(service.prompt()).resolves.toBe(false);
    expect(modes).toEqual(['none', 'prompt', 'none']);
  });

  it('reports a dismissed prompt', async () => {
    const service = new InstallService();
    window.dispatchEvent(fakePrompt('dismissed').event);
    await expect(service.prompt()).resolves.toBe(false);
  });

  it('hides the offer once installed or when running standalone', () => {
    const service = new InstallService();
    window.dispatchEvent(fakePrompt('accepted').event);
    window.dispatchEvent(new Event('appinstalled'));
    expect(service.mode).toBe('none');
    window.dispatchEvent(fakePrompt('accepted').event);
    standalone = true;
    expect(service.mode).toBe('none');
  });
});
