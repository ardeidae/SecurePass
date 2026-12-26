# Security policy

Security is SecurePass's top priority. Thank you for taking the time to report vulnerabilities
responsibly.

## Supported versions

Only the latest version of the `main` branch (the deployed one) receives security fixes.

## Reporting a vulnerability

**Do not open a public issue.** Use GitHub's private reporting: the repository's **Security** tab
→ **Report a vulnerability**, or directly
<https://github.com/ardeidae/SecurePass/security/advisories/new>
([documentation](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)).

If possible, include:

- a description of the problem and its impact (secret leak, generation bias, CSP bypass,
  injection, persistence of sensitive data…);
- the steps to reproduce it, and the browser and version concerned;
- a proof of concept, if you have one;
- a suggested fix, if you have one.

## What to expect

- Acknowledgement within 7 days.
- Assessment and first response within 14 days.
- A fix released as soon as possible depending on severity, followed by a security advisory
  (GitHub Security Advisory), crediting you if you wish.

## Scope

In scope, in particular:

- any bias, predictability or weakness in the random generation;
- any entropy calculation error that would overstate security;
- any network transmission, storage or logging of a password;
- any code injection, or any bypass of the CSP and Trusted Types;
- any caching of sensitive data by the service worker.

Out of scope: attacks that require an already compromised device or browser, the documented
limitations (masking, clipboard, JavaScript memory; see the README) and headers missing because
of the chosen host (see `docs/hosting.md`).
