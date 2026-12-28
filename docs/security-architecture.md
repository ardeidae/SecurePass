# Security architecture

This document describes the threat model, the design choices and the mathematical arguments that
guarantee that the generators are unbiased.

## 1. Threat model

**Protects against:**

- password leaks over the network (no request contains user data; the CSP only allows the site's
  origin);
- leaks through persistent storage (no secret is saved);
- predictable or biased generators;
- code injection into the page (strict CSP, Trusted Types, no dynamic HTML);
- embedding of the site in a third-party page (`frame-ancestors 'none'`, `X-Frame-Options`);
- shoulder surfing (masking).

**Does not protect against:**

- a compromised device, system or browser (spyware, malicious extension, screenshot);
- other applications reading the clipboard;
- a malicious host serving different code (see § 7);
- recovery of a secret from memory by an attacker with access to the process.

## 2. Source of randomness

Every random decision goes through `src/core/crypto-random.ts`, which only uses
`crypto.getRandomValues()`. This module:

- contains no PRNG, no seed, no date;
- fails explicitly if the Web Crypto API is missing (no unsafe fallback, no polyfill);
- takes an injectable `RandomSource`, used only by the tests to replay values and check the
  rejection logic. In production, the source is always `crypto.getRandomValues()`.

`Math.random` is forbidden by ESLint (`no-restricted-properties`) and `scripts/verify-build.mjs`
checks that it is absent from the build.

## 3. Unbiased uniform integer (rejection sampling)

We want `X` uniform on `[0, n)` from `V` uniform on `[0, 2³²)`.

Let `L = 2³² − (2³² mod n)`, the largest multiple of `n` lower than or equal to `2³²`. We draw `V`
and **reject** it as long as `V ≥ L`. Conditionally on acceptance, `V` is uniform on `[0, L)`.
Since `L = k·n`, each residue `r ∈ [0, n)` has exactly `k` preimages in `[0, L)`:
`P(V mod n = r) = k / L = 1 / n`. The result is therefore **exactly** uniform.

The rejection probability is `(2³² mod n) / 2³² < n / 2³²`, below 1/2: the average number of draws
is below 2. A plain `V mod n` without rejection would be biased whenever `n` does not divide `2³²`.

The same principle applies to big integers (`randomBigInt`): we draw the minimal number of bits `b`
such that `2^b ≥ n`, and reject the values `≥ n` (acceptance probability > 1/2).

## 4. Fisher-Yates shuffle

`shuffle` applies Durstenfeld's algorithm: for `i` from `n − 1` down to `1`, element `i` is swapped
with an element of index `j` uniform in `[0, i]`. There are `n · (n − 1) · … · 2 = n!` equally
likely sequences of choices, and each one produces a distinct permutation (the choices can be
rebuilt from the result, from the end to the beginning). Each permutation therefore has a
probability of exactly `1 / n!`.

## 5. Random password under constraints

The usual approach, "place the mandatory characters first, fill in, then shuffle", is **not**
uniform over the set of valid passwords, and the entropy `L · log₂|alphabet|` overestimates it.
SecurePass instead draws **uniformly** among all valid passwords.

The pool is split into **disjoint** categories `C₁ … Cₘ` (lowercase, uppercase, digits, special
characters, deduplicated custom alphabet), of sizes `sᵢ` and minimums `mᵢ`.

**Counting.** Let `fᵢ(n)` be the number of strings of length `n` over `C₁ … Cᵢ` that meet the first
`i` minimums:

```
f₀(0) = 1,  f₀(n > 0) = 0
fᵢ(n) = Σ_{k = mᵢ … n} C(n, k) · sᵢᵏ · fᵢ₋₁(n − k)
```

`N = fₘ(L)` is the exact size of the valid space (computed with `BigInt`s) and the entropy shown is
`log₂ N`. The unit test compares this calculation with an exhaustive enumeration and with an
independent inclusion-exclusion formula.

**Drawing.**

1. From `Cₘ` down to `C₁`, the number `kᵢ` of characters of the category is chosen with probability
   `C(n, k) · sᵢᵏ · fᵢ₋₁(n − k) / fᵢ(n)` (exact `BigInt` draw by rejection). The vector
   `(k₁, …, kₘ)` is obtained with probability `(L! / Π kᵢ!) · Π sᵢ^kᵢ / N`.
2. The sequence of category labels is shuffled with Fisher-Yates: each distinct arrangement of the
   multiset has probability `Π kᵢ! / L!`.
3. Each position receives a uniform character of its category: probability `Π sᵢ^−kᵢ`.

The product equals `1 / N` for **every** valid password: the distribution is exactly uniform, and
no password that breaks a constraint can be produced (`fᵢ` is zero outside the valid space). An
impossible configuration (`N = 0`, sum of minimums greater than the length, empty category,
minimum on a disabled category…) is rejected before any draw.

## 6. Passphrases and pronounceable mode

**Passphrase.** `W` independent uniform draws from a list of `N` distinct words: `W · log₂ N` bits.
Exactly added to this: random capitalization (`+W` bits), a digit added to a uniformly chosen word
(`+log₂(10 · W)`), a special character (`+log₂(S · W)`). The separator can contain neither letters
nor digits, and the words are ASCII lowercase: every output is distinct, so the count is exact.
Without a separator and in lowercase, different word sequences can produce the same string: the
entropy is then an upper bound, flagged in the interface.

**Pronounceable mode.** `S` consonant + vowel syllables (plus a final consonant if the number of
letters is odd); `k = d + s` digits and special characters inserted between the syllables. The
generation space is:

```
(|C| · |V|)^S · |K|^[odd] · (2^S − 1)^[uppercase] · C(S − 1 + k, k) · C(k, d) · |D|^d · |Y|^s
```

Each choice is uniform and independent (positions come from Fisher-Yates on a multiset; the case
from rejection of the empty set), and each output decodes to a single set of choices: the `log₂`
entropy of this product is exact. It is **much lower** than that of a random password of the same
length (a unit test shows it).

## 7. Protecting the page

- **CSP** (header and `<meta>` tag): `default-src 'none'`, `script-src 'self'`, `style-src 'self'`,
  `connect-src 'self'`, `img-src 'self'`, `worker-src 'self'`, `object-src 'none'`,
  `base-uri 'none'`, `form-action 'none'`, `upgrade-insecure-requests`, `frame-ancestors 'none'`
  (header only: forbidden in a `<meta>` tag).
- **Trusted Types**: `require-trusted-types-for 'script'` with a `default` policy that only allows
  same-origin script URLs (worker, service worker) and provides neither `createHTML` nor
  `createScript`: any HTML injection would fail.
- **No inline script**: the theme and the language are applied before the first paint by an
  external file (`public/theme-init.js`). It also preloads the catalogue of the language, a
  same-origin chunk whose address the build writes in the page (`<link rel="modulepreload">` is
  not a Trusted Types sink, and `verify:build` checks that the address is a file of the build).
- **DOM**: only `textContent`, `createElement` and `replaceChildren`. ESLint forbids `innerHTML`,
  `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` and `new Function`.
- **Translations**: the catalogues (`src/i18n/`) are bundled code, not loaded data. They contain no
  HTML; the only recognized markers (`**bold**`, `` `code` ``) are turned into `<strong>`/`<code>`
  nodes filled with `textContent`. Values typed by the user (alphabet, separator…) only appear in
  messages as parameters, hence as text. The chosen language is validated like the rest of the
  preferences (`fr` or `en`, otherwise the browser language).
- **Integrity of the served code**: the application cannot protect itself from a host serving
  different code. Self-host from the sources, or check the repository, if this is part of your
  threat model.

## 8. Life cycle of a secret

1. Generated by the engine (`src/core/`), returned to `app.ts`.
2. Kept in a private field of `PasswordDisplay` and displayed with `textContent` (when visible).
3. Sent with `postMessage` to the zxcvbn Web Worker, in the same origin. The worker does not store
   it.
4. Copied to the clipboard only on explicit action.
5. Replaced at the next generation; "Clear" removes the application's references.

It is never written to storage, a URL, a log or the service worker cache (which only contains the
files listed at build time; an end-to-end test checks this).
