# Contributing to SecurePass

Thank you for your interest! This project favours **security**, **simplicity** and
**maintainability** over new features.

## Setting up

```bash
nvm use            # Node.js version from .nvmrc
npm ci
npx playwright install chromium
npm run dev
```

## Before opening a pull request

```bash
npm run check      # formatting, lint, types, unit tests, build, verification, e2e tests
```

The CI runs the same steps and must pass.

## Project rules

**Security (non-negotiable)**

- Randomness: only through `src/core/crypto-random.ts`. Never `Math.random()`, a seed, a date or a
  home-made PRNG.
- No modulo without rejection, no random sort (`sort(() => …)`): use `randomInt` and `shuffle`.
- Never put a password in storage, a URL, a `console.*` call or an error message.
- No `innerHTML`, `eval`, `new Function`, inline script or inline style. Use `textContent` and DOM
  APIs.
- No remote resource (CDN, font, image, analytics). Everything must be bundled at build time.
- Any change to a generator must keep the entropy calculation **exact** and come with tests
  (statistical ones too if the distribution changes) and an update of
  `docs/security-architecture.md`.
- Security headers are changed only in `config/security-headers.ts`, then in
  `docs/deploy/nginx-security-headers.conf` (a test checks that they match).

**Code**

- Strict TypeScript, ESLint and Prettier without warnings.
- The engine (`src/core/`) never depends on the DOM.
- Any new dependency must be justified (size, maintenance, security) in the pull request.
- Interface: usable with a keyboard and a screen reader, WCAG AA contrast in both themes (the
  axe-core tests must pass).
- Every text of the interface goes through the catalogues (`src/i18n/fr.ts` and `en.ts`).

## Commit messages

Short, descriptive messages in English, following
[Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`,
`chore:`…).

## Vulnerabilities

Do not report them in a public issue: see [SECURITY.md](SECURITY.md).

## Maintenance

- Every Monday, Dependabot proposes npm and GitHub Actions updates (actions pinned by SHA). As a
  precaution against compromised packages, a version is only proposed after 7 days (14 for a major
  version). Development tools are grouped in a single pull request; zxcvbn-ts and Lucide, which are
  bundled in the application, each come separately.
- Merge a Dependabot pull request only if the CI passes. For zxcvbn-ts, also check the release
  notes and the chunk sizes reported by `npm run verify:build`.
- Major versions of TypeScript and typescript-eslint are grouped: the TypeScript 7 pull request
  will only come with a typescript-eslint version that supports it, or fail in CI until then.
- **TypeScript 7**: the project stays on TypeScript 6.0 because the stable typescript-eslint
  release requires `typescript <6.1`. Check regularly:

  ```bash
  npm view typescript-eslint peerDependencies
  ```

  As soon as a stable release accepts TypeScript 7, update `typescript` and `typescript-eslint`.
  The configuration (`tsconfig.json`) is already compatible.

- The word lists are frozen. Any change must follow the rules in `src/data/wordlists/README.md`.
