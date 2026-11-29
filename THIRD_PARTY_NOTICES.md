# Third-party notices

## Word lists

- **EFF Large Wordlist** (`src/data/wordlists/en.json`) — Electronic Frontier Foundation,
  <https://www.eff.org/dice>. Creative Commons Attribution 3.0 United States license
  (CC BY 3.0 US). Modified: 4 words containing a dash removed.
- **yafrdw — Yet Another French Diceware Word List** (`src/data/wordlists/fr.json`) — ewd340,
  <https://github.com/ewd340/yafrdw>, Unlicense. List generated from the **Lexique 3** database
  (<http://www.lexique.org>), distributed under the Creative Commons Attribution-ShareAlike 4.0
  license (CC BY-SA 4.0). Modified: 10 non-ASCII or compound words removed. This derived file is
  redistributed under the same CC BY-SA 4.0 license.

## Dependencies bundled in the build

| Package                                                           | License |
| ----------------------------------------------------------------- | ------- |
| `@zxcvbn-ts/core`                                                 | MIT     |
| `@zxcvbn-ts/language-common`                                      | MIT     |
| `@zxcvbn-ts/language-en`                                          | MIT     |
| `@zxcvbn-ts/language-fr`                                          | MIT     |
| `lucide`                                                          | ISC     |
| `@zxcvbn-ts/dictionary-compression` (dependency of `language-fr`) | MIT     |
| `fastest-levenshtein` (dependency of `core`)                      | MIT     |

Development dependencies (Vite, Vitest, Playwright, ESLint, Prettier, TypeScript, axe-core…) are not
included in the published site.
