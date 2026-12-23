import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cspHeader, cspMeta, securityHeaders } from '../../config/security-headers';

describe('security headers', () => {
  it('uses a strict CSP without unsafe sources', () => {
    for (const csp of [cspHeader, cspMeta]) {
      expect(csp).toContain("default-src 'none'");
      expect(csp).toContain("script-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("base-uri 'none'");
      expect(csp).not.toMatch(/unsafe-|\*|https?:|data:/);
    }
  });

  it('only sends frame-ancestors as a header (ignored in <meta>)', () => {
    expect(cspHeader).toContain("frame-ancestors 'none'");
    expect(cspMeta).not.toContain('frame-ancestors');
  });

  it('defines every header expected by Mozilla HTTP Observatory', () => {
    expect(Object.keys(securityHeaders)).toEqual(
      expect.arrayContaining([
        'Content-Security-Policy',
        'Strict-Transport-Security',
        'X-Content-Type-Options',
        'Referrer-Policy',
        'Permissions-Policy',
        'X-Frame-Options',
      ]),
    );
    const hsts = /max-age=(\d+)/.exec(securityHeaders['Strict-Transport-Security'] ?? '');
    expect(Number(hsts?.[1])).toBeGreaterThanOrEqual(15_768_000); // >= 6 months
  });

  it('keeps the Nginx example in sync', () => {
    const snippet = readFileSync('docs/deploy/nginx-security-headers.conf', 'utf8');
    for (const [name, value] of Object.entries(securityHeaders)) {
      expect(snippet).toContain(`add_header ${name} "${value}" always;`);
    }
  });
});
