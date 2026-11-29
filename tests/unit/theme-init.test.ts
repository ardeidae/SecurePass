/**
 * public/theme-init.js runs before the application, without modules: it reads the
 * stored settings on its own. These tests run it in an isolated context and check
 * that it agrees with the application.
 */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../src/services/settings-storage';

const script = readFileSync('public/theme-init.js', 'utf8');

/** Runs the script against minimal stand-ins for the browser objects it uses; returns the theme. */
function boot(stored?: string): string | undefined {
  const attributes = new Map<string, string>();
  runInNewContext(script, {
    window: { localStorage: { getItem: (key: string) => (key === STORAGE_KEY ? stored : null) } },
    document: {
      documentElement: {
        setAttribute: (name: string, value: string) => attributes.set(name, value),
      },
    },
  });
  return attributes.get('data-theme');
}

const settings = (value: unknown): string => JSON.stringify(value);

describe('theme-init.js', () => {
  it('uses the same storage key as the application', () => {
    expect(script).toContain(`'${STORAGE_KEY}'`);
  });

  it('applies only valid themes', () => {
    expect(boot(settings({ theme: 'dark' }))).toBe('dark');
    expect(boot(settings({ theme: 'light' }))).toBe('light');
    expect(boot(settings({ theme: 'auto' }))).toBeUndefined();
    expect(boot(settings({ theme: 'evil' }))).toBeUndefined();
    expect(boot()).toBeUndefined();
  });

  it('survives corrupted or oversized storage', () => {
    expect(boot('not json {')).toBeUndefined();
    expect(boot(settings({ theme: 'dark', pad: 'x'.repeat(20_000) }))).toBeUndefined();
  });
});
