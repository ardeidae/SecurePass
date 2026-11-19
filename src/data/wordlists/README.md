# Word lists

| File      | Source                                                                                       | License                  | Words |
| --------- | -------------------------------------------------------------------------------------------- | ------------------------ | ----- |
| `en.json` | [EFF Large Wordlist](https://www.eff.org/dice) (2016)                                        | CC BY 3.0 US             | 7,772 |
| `fr.json` | [yafrdw](https://github.com/ewd340/yafrdw), derived from [Lexique 3](http://www.lexique.org) | Unlicense / CC BY-SA 4.0 | 7,766 |

Processing applied (reproducible from the original 7,776-word files):

1. extraction of the word column (the dice numbers are ignored);
2. only the words matching `^[a-z]+$` are kept: words containing a dash, an apostrophe, a space or
   an accented character were removed (EFF: `drop-down`, `felt-tip`, `t-shirt`, `yo-yo`; yafrdw:
   `champ'`, `doña`, `fast food`, `hot dog`, `mat'`, `oto rhino`, `sertão`, `señor`, `statu quo`,
   `week end`);
3. removal of duplicates.

Why: a word containing a possible separator (`-`, space…) would make splitting ambiguous and skew
the entropy calculation; accented characters cause typing and normalization problems. The entropy
shown uses the real size of each list (≈ 12.92 bits per word).

Rules for any change: unique words, ASCII lowercase only, a frozen list bundled with the
application (never downloaded), at least 7,700 words. The
`tests/unit/passphrase-generator.test.ts` test checks these properties.
