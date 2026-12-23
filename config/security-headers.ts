/**
 * Single source of truth for the security policy.
 *
 * - `cspMeta` is injected as a <meta> tag in the built index.html, so the policy
 *   also applies on hosts that cannot send HTTP headers (GitHub Pages).
 *   frame-ancestors is not allowed in a <meta> CSP and is only sent as a header.
 * - `securityHeaders` is sent by `vite preview` (and therefore checked by the
 *   end-to-end tests) and mirrored in docs/deploy/nginx-security-headers.conf,
 *   the configuration used in production (kept in sync by a unit test).
 */
const cspDirectives: [string, string][] = [
  ['default-src', "'none'"],
  ['script-src', "'self'"],
  ['style-src', "'self'"],
  ['img-src', "'self'"],
  ['font-src', "'self'"],
  ['connect-src', "'self'"],
  ['manifest-src', "'self'"],
  ['worker-src', "'self'"],
  ['base-uri', "'none'"],
  ['form-action', "'none'"],
  ['object-src', "'none'"],
  ['require-trusted-types-for', "'script'"],
  ['trusted-types', 'default'],
  ['upgrade-insecure-requests', ''],
];

const serialize = (directives: [string, string][]): string =>
  directives.map(([name, value]) => (value ? `${name} ${value}` : name)).join('; ');

export const cspMeta = serialize(cspDirectives);
export const cspHeader = serialize([...cspDirectives, ['frame-ancestors', "'none'"]]);

export const permissionsPolicy = [
  'accelerometer=()',
  'camera=()',
  'clipboard-read=()',
  'clipboard-write=(self)',
  'display-capture=()',
  'geolocation=()',
  'gyroscope=()',
  'magnetometer=()',
  'microphone=()',
  'payment=()',
  'usb=()',
].join(', ');

export const securityHeaders: Record<string, string> = {
  'Content-Security-Policy': cspHeader,
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': permissionsPolicy,
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};
