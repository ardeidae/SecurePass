# SecurePass

Password and passphrase generator that runs **100% client-side**: no server, no remote API, no
data collection and no tracking. Installable (PWA) and usable **offline**. Interface in English and
French.

## Contents

- [Features](#features)
- [Technologies](#technologies)
- [Getting started](#getting-started)
- [Commands](#commands)
- [Build](#build)
- [Tests](#tests)
- [Deployment](#deployment)
- [PWA and offline use](#pwa-and-offline-use)
- [Privacy policy](#privacy-policy)
- [Security architecture](#security-architecture)
- [Limitations](#limitations)
- [Code structure](#code-structure)
- [Contributing](#contributing)
- [License](#license)

## Features

**Three tabs: random password, passphrase, username**

- **Random password**: 8 to 128 characters; lowercase, uppercase, digits and special characters,
  each of which can be turned off; a configurable minimum per category; a custom set of special
  characters; a custom alphabet; exclusion of ambiguous characters (`0 O 1 l I 5 S 8 B`) and of any
  chosen characters. The result **always meets the constraints exactly**. An impossible
  configuration is rejected with an explicit message. The character set actually used (after
  exclusions) is shown below the settings.

  Field rules:

  | Field               | Accepts                                                                 | Counts towards a minimum       |
  | ------------------- | ----------------------------------------------------------------------- | ------------------------------ |
  | Special characters  | symbols only (`!@#`, `€§`…), no letter or digit, accented ones included | yes (special characters)       |
  | Custom alphabet     | any visible character, accented letters included                        | no, presence not guaranteed    |
  | Excluded characters | any character; **case-sensitive**                                       | takes precedence over the rest |

  The custom alphabet adds characters outside the categories (`é`, `ñ`…) or, with every category
  unchecked, enforces a restricted set (`0123456789abcdef`). Its characters already present in a
  checked category are ignored. In pronounceable mode, letter exclusion is case-insensitive.

- **Passphrase**: 3 to 15 words from bundled dictionaries (EFF Large Wordlist for English, yafrdw
  for French); a separator of your choice (dash, underscore, dot, space, none or custom);
  capitalization (lowercase, first letter, uppercase, random per word); an optional digit and
  special character.
- **Pronounceable variant** of the random password ("Pronounceable" box, experimental):
  consonant + vowel syllables with French or English sounds, uppercase, an exact number of digits
  and special characters, letter exclusion. Example: `Luma7!vori`.
- **Username**: 1 to 4 words from the same dictionaries, an optional separator (`-`, `_`, `.`),
  capitalized first letters, 0 to 8 trailing digits. Example: `Lantern4821`. A username is not a
  secret: the tab shows the number of possible combinations, without a strength estimate (nothing
  is sent to the zxcvbn worker). Email aliases are not offered.

**Display and strength**

- Visible or masked display (`••••`), with an option to mask at startup.
- One-click copy with visual feedback and an accessible announcement, regeneration, clearing.
- **Theoretical entropy**, computed exactly on the real generation space, constraints included.
- **Strength estimate** by zxcvbn-ts (score 0 to 4, label, suggestions), run locally in a Web
  Worker.

**Interface**

- Light, dark and automatic themes (`prefers-color-scheme`), applied immediately.
- **English (US) or French interface**: a drop-down list in the header (it shows the current
  language, abbreviated on small screens), the browser language by default, the choice saved with
  the preferences. Switching translates everything in place (error messages, warnings, zxcvbn
  suggestions) without regenerating the displayed value. The interface language is independent of
  the dictionary language (passphrases, usernames).
- Responsive (desktop, tablet, mobile), fully usable with the keyboard, WCAG 2.2 AA compliant
  (checked automatically with axe-core in both themes and both languages).
- Preferences saved locally (never the passwords), validated when loaded, versioned and resettable.

## Technologies

| Area      | Choice                                                              |
| --------- | ------------------------------------------------------------------- |
| Language  | TypeScript 6 in strict mode, ES modules, semantic HTML5, modern CSS |
| Build     | Vite 8                                                              |
| Interface | Plain TypeScript, no framework; bundled Lucide icons                |
| Strength  | `@zxcvbn-ts/core` + `language-common`, `language-fr`, `language-en` |
| Tests     | Vitest (unit), Playwright (end-to-end), axe-core (accessibility)    |
| Quality   | ESLint (strict typescript-eslint), Prettier                         |
| CI/CD     | GitHub Actions; deployment with Nginx (VPS) or GitHub Pages         |

Runtime dependencies: **zxcvbn-ts** (4 packages) and **lucide**. Everything is bundled at build
time: no CDN, no remote font or resource. Versions are pinned in `package-lock.json`.

> **TypeScript 7** (the native Go port) is not used yet: the stable typescript-eslint release does
> not support it (`typescript <6.1`). The configuration is already compatible; see
> [CONTRIBUTING.md](CONTRIBUTING.md#maintenance).

## Getting started

Requirements: Node.js 22.12+, 24 or 26 (see `.nvmrc`) and npm.

```bash
git clone https://github.com/ardeidae/SecurePass.git
cd SecurePass
npm ci
npm run dev
```

The application is served at <http://localhost:5173>. In development, the CSP and the service
worker are not active: use `npm run build && npm run preview` to test the production behaviour.

## Commands

| Command                | Purpose                                             |
| ---------------------- | --------------------------------------------------- |
| `npm run dev`          | Development server                                  |
| `npm run build`        | Production build in `dist/`                         |
| `npm run preview`      | Serves `dist/` with the production security headers |
| `npm run typecheck`    | TypeScript check                                    |
| `npm run lint`         | ESLint                                              |
| `npm run format`       | Prettier formatting (`format:check` to check only)  |
| `npm run test:unit`    | Unit tests (Vitest)                                 |
| `npm run test:e2e`     | Build, then end-to-end tests (Playwright)           |
| `npm run verify:build` | Checks the artifacts in `dist/`                     |
| `npm run check`        | Runs every CI check in sequence                     |
| `npm run icons`        | Regenerates the PWA PNG icons from the SVG sources  |

Before running the end-to-end tests for the first time: `npx playwright install chromium`.

## Build

```bash
npm run build                         # site served at the root (/)
BASE_PATH=/SecurePass/ npm run build  # site served from a sub-folder
npm run verify:build
```

`BASE_PATH` sets the base path (GitHub Pages project sites). The build produces:

- `index.html` with the CSP in a `<meta>` tag;
- hashed JavaScript and CSS files (`assets/`), including chunks loaded on demand for the passphrase
  dictionaries and for zxcvbn-ts;
- `sw.js`, the service worker, with its precache list and a cache version computed from the
  content;
- the English and French PWA manifests.

`verify:build` checks that the files are present, the CSP, the absence of inline scripts or styles,
third-party URLs, `eval`, `Math.random`, `innerHTML` and source maps, the consistency of the
precache and the size budgets (initial JavaScript < 30 KiB gzip, CSS < 10 KiB gzip).

The initial JavaScript weighs about **19 KiB gzip**. The English catalogue is only loaded for an
English interface, and the zxcvbn dictionaries (≈ 2.3 MB uncompressed) only inside the Web Worker,
once the page is interactive.

## Tests

```bash
npm run test:unit
npx playwright install chromium   # once
npm run test:e2e
```

**Unit tests** (`tests/unit/`): every category, lengths, minimums, ambiguous characters, custom
alphabets, impossible or contradictory configurations, passphrases, pronounceable mode, usernames,
entropy (checked by exhaustive enumeration and by inclusion-exclusion), zxcvbn, persistence,
validation of stored data and reset, translations (complete catalogues, fully translated page,
lazy loading of English) and the parity of the `theme-init.js` startup script with the
application. Statistical tests (χ²) check the uniformity of rejection sampling, of Fisher-Yates and
of constrained sampling; white-box tests check the rejection logic with a scripted random source.

> Statistical tests only detect gross biases. The absence of bias is proven mathematically: see
> [docs/security-architecture.md](docs/security-architecture.md).

**End-to-end tests** (`tests/e2e/`), on the production build, on desktop and mobile: navigation
between modes, generation, display and masking, copy, settings and persistence, configuration
errors, themes, languages, installation (Chromium and iOS help), responsive layout, accessibility
(axe-core, WCAG 2.2 AA, light and dark themes, English and French), keyboard, manifests, security
headers and **offline use** after a first visit. A shared fixture fails any test that triggers a
request to a third-party domain, a console error or a CSP violation.

## Deployment

The application is a static site: the content of `dist/` can be served by any HTTPS server. Two
targets are provided:

- **Nginx server (VPS)**, the recommended target: it is the only one that sends every security
  header (full CSP with `frame-ancestors`, HSTS, COOP/COEP…). Configuration in
  `docs/deploy/nginx.conf` and `docs/deploy/nginx-security-headers.conf`; releases are uploaded
  with `rsync` from the `dist/` folder.
- **GitHub Pages**: the `pages.yml` workflow deploys `main` automatically **after** the CI
  succeeds. Enable _Settings → Pages → Source: GitHub Actions_. The base path is
  `/<repository-name>/` (`/SecurePass/`); for a custom domain or a user site, set the repository
  variable `BASE_PATH=/`. GitHub Pages cannot send HTTP headers: only the `<meta>` CSP applies.

Details, limitations and production checks: [docs/hosting.md](docs/hosting.md).

## PWA and offline use

- Complete manifest (`public/manifest.webmanifest`), 192/512 px icons, a _maskable_ icon and an
  Apple icon. Relative paths, compatible with any base path.
- Hand-written service worker (`src/sw/service-worker.ts`, no Workbox):
  - every build file is precached at installation, dictionaries included;
  - one cache per version (content fingerprint), old caches deleted on activation;
  - **no runtime caching**: only the static files listed at build time are served from the cache;
    non-GET requests and requests to another origin are never intercepted;
  - when a new version is available, the application offers to update.
- The `pwa.spec.ts` end-to-end test visits the application, cuts the network, reloads, then checks
  generation, passphrases and the zxcvbn estimate offline.

**Installation**: an "Install" button appears in the header when the browser allows it (Chrome,
Edge, Android: it opens the browser's installation prompt). On iPhone and iPad, where installation
cannot be triggered by a script, it opens a "Share → Add to Home Screen" help. The button
disappears once the application is installed.

To test the installation by hand: `npm run build && npm run preview`, open
<http://localhost:4173>, install the application from the browser, then switch to airplane mode.

## Privacy policy

SecurePass collects **no** data.

- No application server, no API, no account.
- No cookies, analytics, trackers or telemetry.
- Passwords never leave the browser: they are neither sent nor stored (no `localStorage`,
  `sessionStorage`, IndexedDB, history or log).
- Only the **preferences** (length, options, language, theme, masking) are saved in the browser's
  `localStorage`. "Reset settings" deletes them.
- As for any website, the host sees the requests that download the static files (IP address, user
  agent). It never sees the passwords.

## Security architecture

Summary; details and proofs are in [docs/security-architecture.md](docs/security-architecture.md).

- **Randomness**: only `crypto.getRandomValues()` (Web Crypto API). No `Math.random()` (forbidden by
  ESLint and checked in the build), no seed, no home-made PRNG, no polyfill.
- **No bias**: integers drawn by _rejection sampling_ (no plain modulo), Fisher-Yates shuffle, and
  an **exactly uniform** draw among every password that meets the constraints (dynamic programming
  on `BigInt`s).
- **Exact entropy**: computed on the real size of the generation space.
- **DOM-free engine**: `src/core/` is testable in Node and never touches the interface.
- **No HTML injection**: only `textContent` and DOM APIs; `innerHTML`, `eval` and the like are
  forbidden by ESLint and absent from the build.
- **Restrictive CSP**: `default-src 'none'`, scripts and styles from `'self'` only, no `unsafe-*`,
  `connect-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`,
  `frame-ancestors 'none'` (header), and enforced **Trusted Types**.
- **Headers**: HSTS, `X-Content-Type-Options`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy`, COOP, CORP, COEP, `X-Frame-Options`.
- **Storage**: a whitelist of preference fields; data read back is treated as untrusted and
  validated field by field.
- **Supply chain**: few dependencies, pinned versions, `npm audit` in CI, Dependabot with a
  cooldown, GitHub Actions pinned by SHA, minimal permissions.

## Limitations

- **Masking** protects against prying eyes, not against a screenshot, spyware, a browser extension
  or a malicious script with access to the page.
- **Clipboard**: it can be read by other applications, and is sometimes synchronized or kept in a
  history by the system. The application cannot reliably clear it.
- **Memory**: JavaScript cannot guarantee that a string is wiped. "Clear" drops every reference held
  by the application, with no guarantee at the JavaScript engine level.
- **Compromised device**: a compromised system or browser compromises every secret generated on it.
- **Entropy and zxcvbn** are indicators. Entropy describes the generator; zxcvbn estimates how well
  one specific value resists dictionary and pattern attacks. The crack times shown are indicative
  and never a guarantee.
- **Pronounceable mode**: its generation space is much smaller than that of a random password of
  the same length (about 3.1 to 3.9 bits per letter, against 6.4 bits per character in random mode
  with the four categories). It is not equivalent in security. For a memorable secret, prefer a
  passphrase.
- **Passphrase without separator or capitals**: two different word sequences can produce the same
  string; the entropy shown is then an upper bound (a warning is displayed).
- **Non-ASCII characters** are accepted with a warning (symbols such as `€` in the special
  characters, letters such as `é` in the custom alphabet), because many services reject them or
  normalize them differently. Accents typed in decomposed form are normalized (NFC) and isolated
  combining marks are rejected.
- **Word lists**: words containing a dash, an apostrophe, a space or an accent were removed to
  guarantee unambiguous splitting (EFF: 7,772 words, French: 7,766 words). Entropy uses these real
  sizes.
- **Translation**: the PWA manifest exists in two versions (`manifest.webmanifest`,
  `manifest.en.webmanifest`); the page points to the one of the chosen language, so the installed
  application is named in that language (it does not change afterwards). The Open Graph tags, read
  by social network bots that do not run JavaScript, are in English. For an English browser, the
  page is hidden while it is translated (a few milliseconds, 3 s at most if the script fails) so
  that the French source text is never shown.

## Code structure

```
src/
  app/          app.ts (entry point, orchestration), options.ts
  components/   password-display, password-strength, settings-panel, mode-tabs, notification, icons
  core/         crypto-random, password-generator, passphrase-generator,
                pronounceable-generator, username-generator, strength-estimator, entropy
                                                                     ← DOM-free
  i18n/         fr.ts (reference catalogue), en.ts, index.ts (t()), dom.ts (static texts)
  services/     settings-storage, clipboard, theme, strength (worker client), wordlists,
                service-worker (registration), install, trusted-types
  workers/      strength.worker.ts (zxcvbn-ts off the main thread)
  sw/           service-worker.ts (compiled to dist/sw.js)
  styles/       main.css, themes.css, components.css, responsive.css
  data/wordlists/ fr.json, en.json
  types/        settings.ts, generator.ts
  utils/        validation.ts
config/         security-headers.ts (single source of the headers and of the CSP)
public/         manifests, icons, favicon, theme-init.js, robots.txt
tests/          unit/ (Vitest), e2e/ (Playwright)
.github/        workflows/ci.yml, workflows/pages.yml, dependabot.yml
docs/           security-architecture.md, hosting.md, deploy/
```

There is no router: the application is a single page.

**Translations.** The texts of `index.html` are written in French and marked with
`data-i18n="key"` (or `data-i18n-attr` for `aria-label` and `title`). The `en.ts` catalogue is
typed against `fr.ts`: a missing key or a forgotten parameter is a compile error.
`tests/unit/i18n.test.ts` checks that the HTML matches the French catalogue and that no text or
accessible label is left out. To add a text: a key in `fr.ts` and `en.ts`, then `data-i18n` in the
page. Messages contain no HTML: only `**bold**` and `` `code` `` are recognized, and rendered with
`createElement`/`textContent`.

## Contributing

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). To report a vulnerability,
follow [SECURITY.md](SECURITY.md) (no public issue).

## License

Code under the [MIT](LICENSE) license. Word lists and dependencies: see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
