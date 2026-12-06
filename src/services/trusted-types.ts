/**
 * Trusted Types default policy.
 *
 * The CSP enforces `require-trusted-types-for 'script'`. The application never
 * injects HTML (no innerHTML), so `createHTML` and `createScript` are not provided:
 * any such attempt throws. Script URLs (Web Worker, Service Worker, dynamic chunks)
 * are allowed only when they are same-origin.
 */
interface TrustedTypePolicyFactoryLike {
  createPolicy(name: string, rules: { createScriptURL?: (input: string) => string }): unknown;
}

export function sameOriginScriptUrl(input: string, origin: string = location.origin): string {
  const url = new URL(input, location.href);
  if (url.origin !== origin) {
    throw new TypeError('Script URL refused: external origin.');
  }
  return url.href;
}

export function installTrustedTypesPolicy(): void {
  const factory = (globalThis as { trustedTypes?: TrustedTypePolicyFactoryLike }).trustedTypes;
  if (!factory) return;
  try {
    factory.createPolicy('default', { createScriptURL: (input) => sameOriginScriptUrl(input) });
  } catch {
    // Policy already defined (e.g. hot reload in development).
  }
}
