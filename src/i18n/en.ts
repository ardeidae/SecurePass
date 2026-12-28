/** English (US) messages. The type forces exactly the keys (and parameters) of `fr.ts`. */
import type { fr } from './fr';

type Catalogue = { readonly [K in keyof typeof fr]: (typeof fr)[K] };

export const en: Catalogue = {
  // Document
  'meta.title': 'SecurePass – Local and secure password generator',
  'meta.description':
    'Generate strong passwords, passphrases and pronounceable passwords, 100% in your browser: no server, no tracking, works offline.',

  // Language selector
  'locale.label': 'Interface language',

  // Header
  'header.skip': 'Skip to the generator',
  'header.home': 'SecurePass, home',
  'theme.group': 'Theme',
  'theme.light': 'Light',
  'theme.lightTitle': 'Light theme',
  'theme.dark': 'Dark',
  'theme.darkTitle': 'Dark theme',
  'theme.auto': 'Automatic',
  'theme.autoTitle': 'Automatic theme (system)',
  'install.label': 'Install',
  'install.title': 'Install the app',
  'install.titleIos': 'Add to Home Screen',
  'privacy.open': 'Privacy',

  // Page
  'page.title': 'Password generator',
  'page.lead': '100% local: nothing is sent, nothing is stored. Works offline.',
  'result.heading': 'Result',
  'tabs.label': 'Generation mode',
  'tabs.random': 'Random',
  'tabs.passphrase': 'Passphrase',
  'tabs.username': 'Username',

  // Result
  'action.show': 'Show',
  'action.hide': 'Hide',
  'action.clear': 'Clear',
  'action.copy': 'Copy',
  'action.copied': 'Copied',
  'action.generate': 'Generate',
  'action.close': 'Close',
  'display.empty.password': 'No password',
  'display.empty.username': 'No username',
  'display.emptyLabel.password': 'No password generated',
  'display.emptyLabel.username': 'No username generated',
  'display.generated.password': 'Generated password',
  'display.generated.username': 'Generated username',
  'display.masked.password': (p) => `Hidden password, ${p.count} characters`,
  'display.masked.username': (p) => `Hidden username, ${p.count} characters`,
  'display.show.password': 'Show the password',
  'display.show.username': 'Show the username',
  'display.hide.password': 'Hide the password',
  'display.hide.username': 'Hide the username',
  'display.clear.password': 'Clear the password',
  'display.clear.username': 'Clear the username',
  'errors.title': 'Impossible configuration:',
  'errors.generation': 'Generation failed (resource unavailable).',

  // Entropy and strength
  'entropy.title': 'Theoretical entropy',
  'entropy.help':
    'Computed on the actual generation space (constraints included). It describes the generator, not a guarantee of resistance.',
  'entropy.value': (p) => `≈ ${p.bits} bits · ${p.level}`,
  'entropy.level.very-weak': 'Very low',
  'entropy.level.weak': 'Low',
  'entropy.level.fair': 'Fair',
  'entropy.level.strong': 'High',
  'entropy.level.very-strong': 'Very high',
  'combinations.title': 'Possible combinations',
  'combinations.help':
    'Number of different names these settings can produce. A username is not a secret: this number only tells how unlikely it is to be guessed or already taken.',
  'strength.title': 'Strength estimate',
  'strength.zxcvbnLink': 'zxcvbn-ts project on GitHub',
  'link.newTab': ' (opens in a new tab)',
  'strength.pending': 'Analyzing…',
  'strength.pendingDetail': 'Local analysis in progress…',
  'strength.unavailable': 'Estimate unavailable.',
  'strength.empty': 'Generate a password to get an estimate.',
  'strength.guessesBefore': 'About 10',
  'strength.guessesAfter': (p) =>
    ` estimated guesses. Offline attack on a slow hash: ${p.time} (indicative, no guarantee).`,
  'score.0': 'Weak',
  'score.1': 'Fair',
  'score.2': 'Good',
  'score.3': 'Strong',
  'score.4': 'Excellent',
  'note.title': 'Experimental mode.',
  'note.body':
    'A pronounceable password is easier to remember but has much less entropy than a random password of the same length. Prefer a passphrase for a secret you need to memorize.',

  // Settings: common
  'settings.title': 'Settings',
  'settings.length': 'Length',
  'settings.lengthSlider': 'Length (slider)',
  'settings.characters': 'Characters',
  'settings.advanced': 'Advanced options',
  'settings.min': 'min.',
  'settings.count': 'count',
  'settings.symbolSetPossible': 'Possible special characters',
  'settings.words': 'Number of words',
  'settings.wordsSlider': 'Number of words (slider)',
  'settings.dictionary': 'Dictionary language',
  'lang.fr': 'French',
  'lang.en': 'English',
  'lang.enEff': 'English (EFF)',
  'separator.dash': 'Hyphen (-)',
  'separator.underscore': 'Underscore (_)',
  'separator.dot': 'Dot (.)',
  'separator.space': 'Space',
  'separator.none': 'None',
  'separator.custom': 'Custom…',

  // Categories
  'category.lowercase': 'Lowercase',
  'category.uppercase': 'Uppercase',
  'category.digits': 'Digits',
  'category.symbols': 'Special characters',
  'category.custom': 'Custom alphabet',

  // Random
  'random.pronounceable': 'Pronounceable',
  'random.pronounceableHint':
    'Syllables that are easy to read and dictate (experimental, less entropy for the same length).',
  'random.minLowercase': 'Minimum number of lowercase letters',
  'random.minUppercase': 'Minimum number of uppercase letters',
  'random.minDigits': 'Minimum number of digits',
  'random.minSymbols': 'Minimum number of special characters',
  'random.excludeAmbiguous': 'Exclude ambiguous characters',
  'random.symbolSet': 'Allowed special characters',
  'random.symbolHelp':
    'Symbols only: letters and digits, accented or not, are refused. They count towards the special character minimum.',
  'random.exclude': 'Characters to exclude',
  'random.excludeHelp':
    'Case sensitive: excluding “a” does not remove “A”. Exclusion applies to every category, including special characters and the custom alphabet.',
  'random.useCustom': 'Add a custom alphabet',
  'random.customHelp':
    'Adds characters to the draw, for example accented letters (é ñ) or, with every category unchecked, a restricted set (0123456789abcdef). No minimum: these characters count in no category and are not guaranteed to appear. Some services may refuse non-ASCII characters.',
  'pool.title': 'Character set in use:',
  'pool.none': 'none (impossible configuration)',
  'pool.summary': (p) => `${p.size} ${p.size > 1 ? 'characters' : 'character'} (${p.details})`,
  'pool.short.lowercase': 'lowercase',
  'pool.short.uppercase': 'uppercase',
  'pool.short.digits': 'digits',
  'pool.short.symbols': 'special',
  'pool.short.custom': 'custom',

  // Pronounceable
  'pronounceable.language': 'Sounds',
  'pronounceable.uppercase': 'Uppercase (at least one)',
  'pronounceable.digitCount': 'Number of digits',
  'pronounceable.symbolCount': 'Number of special characters',
  'pronounceable.exclude': 'Letters or characters to exclude',
  'pronounceable.excludeHelp': 'Case insensitive for letters: excluding “a” also removes “A”.',
  'pronounceable.help':
    'Syllables alternate consonant and vowel. Digits and special characters are inserted between syllables. The displayed figure is exact.',

  // Passphrase
  'passphrase.capitalization': 'Capitalization',
  'capitalization.lower': 'All lowercase',
  'capitalization.title': 'First letter uppercase',
  'capitalization.upper': 'All uppercase',
  'capitalization.random': 'Random (per word)',
  'passphrase.separator': 'Separator',
  'passphrase.customSeparator': 'Custom separator',
  'passphrase.additions': 'Additions',
  'passphrase.addDigit': 'Add a digit',
  'passphrase.addSymbol': 'Add a special character',
  'passphrase.help':
    'Built-in dictionaries: EFF Large Wordlist (English) and yafrdw (French), about 7,770 words each, i.e. ≈ 12.9 bits per word.',

  // Username
  'username.separator': 'Separator between words',
  'username.capitalize': 'Capitalize the first letter of each word',
  'username.digits': 'Digits added at the end',
  'username.help':
    'Example: `Lantern4821`. Words come from the same dictionaries as passphrases. A username is not a secret: use it with a strong password.',

  // Preferences and footer
  'prefs.title': 'Preferences',
  'prefs.mask': 'Hide the result at startup',
  'prefs.reset': 'Reset settings',
  'footer.local': 'Generated in your browser with the Web Crypto API. No data leaves your device.',
  'footer.license': 'Free software under the MIT license.',
  'footer.source': 'Source code',

  // Privacy dialog
  'privacy.title': 'Privacy and security',
  'privacy.does': 'What the app does',
  'privacy.does1':
    'Everything is computed in your browser. There is no application server and no remote API.',
  'privacy.does2':
    'Randomness comes exclusively from `crypto.getRandomValues()` (Web Crypto API), with unbiased sampling.',
  'privacy.does3': 'No password is ever stored: no local storage, no history, no log.',
  'privacy.does4':
    'Only your settings (length, options, theme, language…) are kept in your browser’s local storage.',
  'privacy.does5': 'No cookies, no audience measurement, no trackers, no telemetry.',
  'privacy.does6': 'Once installed, the app works fully offline.',
  'privacy.limits': 'Limits to be aware of',
  'privacy.limit1':
    'Hiding (••••) only protects against shoulder surfing. It does not protect against a screenshot, spyware or a malicious extension.',
  'privacy.limit2':
    'The clipboard is accessible to other applications and may be synced or kept in a history by the system. Paste, then clear it quickly.',
  'privacy.limit3':
    'JavaScript cannot reliably erase a value from memory: clearing removes the password from the app, with no guarantee at engine level.',
  'privacy.limit4':
    'Entropy and the strength estimate are indicators, not guarantees. Cracking times are indicative.',
  'privacy.limit5': 'A compromised device compromises any secret generated or displayed on it.',

  // iOS installation dialog
  'ios.title': 'Install on iPhone or iPad',
  'ios.intro':
    'iOS does not allow installation from a button. It takes two taps, from Safari (or Chrome and Edge since iOS 16.4):',
  'ios.step1':
    'Tap the **Share** button, at the bottom of the screen on iPhone or at the top right on iPad.',
  'ios.step2': 'Choose **Add to Home Screen** (scroll the list if needed), then **Add**.',
  'ios.outro': 'SecurePass will then open like an app and work offline.',

  // Notifications
  'toast.generated.password': 'New password generated.',
  'toast.generated.username': 'New username generated.',
  'toast.cleared.password': 'Password cleared.',
  'toast.cleared.username': 'Username cleared.',
  'toast.copied': 'Copied to the clipboard. Remember to clear it after use.',
  'toast.copyFailed': 'Copy failed: allow clipboard access or copy manually.',
  'toast.reset': 'Settings reset.',
  'toast.installed': 'App installed.',
  'toast.update': 'A new version is available.',
  'toast.updateAction': 'Update',

  // Validation (shared)
  'check.invisible': (p) => `${p.label}: spaces and invisible characters are not allowed.`,
  'check.lettersDigits': (p) =>
    `${p.label}: letters and digits, accented ones included, are not allowed (${p.found}).`,
  'check.combining': (p) => `${p.label}: standalone combining marks are not allowed.`,
  'check.nonAscii': (p) =>
    `${p.label}: non-ASCII characters present. Some services may refuse or alter them.`,
  'check.emptyList': (p) => `${p.label}: the list is empty.`,
  'check.maxChars': (p) => `${p.label}: ${p.max} characters maximum.`,
  'check.lengthRange': (p) => `The length must be an integer between ${p.min} and ${p.max}.`,
  'check.wordCountRange': (p) => `The number of words must be between ${p.min} and ${p.max}.`,
  'check.wordlistSmall': 'Word list too small.',
  'check.wordlistDuplicates': 'The word list contains duplicates.',
  'check.wordlistAscii': 'The word list must contain only lowercase ASCII words.',

  // Random password messages
  'random.useCustomHint':
    ' To add accented or other letters, use the custom alphabet (advanced options).',
  'random.minInvalid': (p) => `${p.label}: the minimum must be a non-negative integer.`,
  'random.minDisabled': (p) =>
    `${p.label}: a minimum of ${p.min} is requested but the category is disabled.`,
  'random.tooManyExcluded': 'Too many characters to exclude.',
  'random.categoryEmpty': (p) => `${p.label}: no character left after exclusions.`,
  'random.customEmpty':
    'Empty custom alphabet: fill it in or select at least one character category.',
  'random.customUseless':
    'Custom alphabet: all its characters are already included or excluded, it adds nothing.',
  'random.noCategory': 'Select at least one character category.',
  'random.minSumTooLarge': (p) =>
    `The sum of the minimums (${p.total}) exceeds the password length (${p.length}).`,
  'random.unsatisfiable': 'No password can satisfy these constraints.',

  // Passphrase messages
  'passphrase.separatorTooLong': (p) => `The separator must be at most ${p.max} characters.`,
  'passphrase.separatorLetters': 'The separator must contain neither letters nor digits.',
  'passphrase.separatorInvisible': 'The separator contains a forbidden invisible character.',
  'passphrase.ambiguous':
    'Without separator or capitals, different word combinations can produce the same result: the displayed entropy is an upper bound.',

  // Pronounceable messages
  'pronounceable.digitCountInvalid': 'Digits: the count must be an integer of at least 1.',
  'pronounceable.symbolCountInvalid':
    'Special characters: the count must be an integer of at least 1.',
  'pronounceable.noConsonant': 'Every consonant is excluded.',
  'pronounceable.noVowel': 'Every vowel is excluded.',
  'pronounceable.noDigit': 'Every digit is excluded.',
  'pronounceable.noSymbol': 'No special character available.',
  'pronounceable.tooManyExtras': (p) =>
    `Too many digits and special characters: at least ${p.min} letters are needed.`,

  // Username messages
  'username.wordCountRange': (p) => `The number of words must be between ${p.min} and ${p.max}.`,
  'username.digitCountRange': (p) => `The number of digits must be between 0 and ${p.max}.`,
  'username.separatorInvalid': 'Unsupported separator (none, hyphen, underscore or dot).',
  'username.ambiguous':
    'Without separator or capitals, different word combinations can produce the same name: the displayed number of combinations is an upper bound.',
};
