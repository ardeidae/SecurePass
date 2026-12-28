# Hosting and HTTP headers

HTTP headers are sent by the server: an HTML page cannot set all of them. The single source of the
policy is [`config/security-headers.ts`](../config/security-headers.ts):

- the CSP is injected as a `<meta>` tag in `index.html` at build time (without `frame-ancestors`,
  which is ignored in a `<meta>` tag);
- `vite preview` sends the full headers (the end-to-end tests check them);
- the production Nginx configuration is kept identical by `tests/unit/security-headers.test.ts`.

Two targets are documented: an **Nginx server** (VPS, recommended: every header) and **GitHub
Pages** (simple, but without HTTP headers).

## Headers sent

| Header                         | Value (summary)                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------- |
| `Content-Security-Policy`      | `default-src 'none'`, everything else `'self'`, Trusted Types, `frame-ancestors 'none'` |
| `Strict-Transport-Security`    | `max-age=63072000; includeSubDomains`                                                   |
| `X-Content-Type-Options`       | `nosniff`                                                                               |
| `X-Frame-Options`              | `DENY` (for older browsers)                                                             |
| `Referrer-Policy`              | `no-referrer`                                                                           |
| `Permissions-Policy`           | camera, microphone, geolocation, payment… disabled; `clipboard-write=(self)`            |
| `Cross-Origin-Opener-Policy`   | `same-origin`                                                                           |
| `Cross-Origin-Resource-Policy` | `same-origin`                                                                           |
| `Cross-Origin-Embedder-Policy` | `require-corp`                                                                          |

PWA compatibility: the service worker, the manifests and the zxcvbn worker are served from the same
origin, which `worker-src 'self'`, `manifest-src 'self'`, `connect-src 'self'` and COEP/CORP allow.
`sw.js` and `index.html` must be served with `Cache-Control: no-cache` so that updates are
detected.

**HSTS**: only add `preload` if the whole domain and its subdomains will stay on HTTPS for good.
Remove `includeSubDomains` if a subdomain must stay on HTTP.

## GitHub Pages

- Deployment: `.github/workflows/pages.yml`, after the CI succeeds on `main`. Enable _Settings →
  Pages → Source: GitHub Actions_.
- **Limitations**: GitHub Pages cannot set HTTP headers. Only the `<meta>` CSP applies, so
  **without** `frame-ancestors`: the site can be embedded in a third-party iframe. GitHub sends
  HSTS on `*.github.io` (and for a custom domain with "Enforce HTTPS"), but
  `X-Content-Type-Options`, `Referrer-Policy` (the `<meta name="referrer">` tag makes up for it),
  `Permissions-Policy` and COOP/COEP cannot be configured.
- Consequence: the Mozilla HTTP Observatory grade will be limited. For the best grade, serve the
  site with Nginx (below).

## Nginx (VPS)

**Prerequisites:** a domain name whose DNS record already points to the VPS (Let's Encrypt
checks it), SSH access, and Nginx and Certbot installed. On Debian or Ubuntu:

```bash
sudo apt install nginx certbot python3-certbot-nginx
sudo mkdir -p /var/www/securepass
sudo chown "$USER" /var/www/securepass   # the account used by rsync
```

**Installation, once:**

1. Copy the two configuration files to the VPS, for example with
   `scp docs/deploy/nginx*.conf user@vps:/tmp/`.
2. Install `nginx-security-headers.conf` as `/etc/nginx/snippets/securepass-headers.conf`.
3. Install `nginx.conf` as `/etc/nginx/sites-available/securepass` and adapt the domain
   (`securepass.example.org`), the certificate paths and, if needed, the root
   `/var/www/securepass`.
4. Obtain the certificates, for example with `sudo certbot certonly --nginx -d your-domain.example`
   (renewal is automatic).
5. Enable the site, check, then reload:

   ```bash
   sudo ln -s /etc/nginx/sites-available/securepass /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```

**Getting a build.** The repository does not contain the built site (`dist/` is generated, not
versioned). Either:

- build it yourself, which is recommended: `npm ci && npm run build && npm run verify:build`
  (Node.js version from `.nvmrc`);
- or download the `dist` artifact of a successful CI run (_Actions_ → the run → _Artifacts_). It
  is built for the root path `/`, only uploaded once every check passed, and kept for 7 days.
  Unzip it before uploading.

**Releasing a version**, from a workstation:

```bash
git pull
npm ci && npm run build && npm run verify:build
rsync -av --delete dist/ user@vps:/var/www/securepass/
```

`--delete` removes the old hashed files; the service worker of the new version only references the
new ones. Visitors get the update on their next visit (a message offers to reload).

**Things to watch:**

- `add_header` is not inherited by a `location` block that defines its own `add_header`; this is
  why the snippet is included in every block.
- To serve the site from a sub-folder, build with `BASE_PATH=/sub-folder/` and adapt the `location`
  blocks.
- If another service runs on the same domain, keep HSTS `includeSubDomains` only if every
  subdomain is on HTTPS.

## Checking the headers in production

```bash
curl -sI https://your-domain.example/ | grep -iE 'content-security|strict-transport|x-content|referrer|permissions|cross-origin|x-frame'
curl -sI https://your-domain.example/sw.js | grep -i cache-control
```

Then scan the site with [Mozilla HTTP Observatory](https://developer.mozilla.org/en-US/observatory)
and check in the developer tools (Application tab) that the service worker is active and that the
application works offline.
