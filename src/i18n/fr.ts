/** French messages. */
export const fr = {
  // Categories
  'category.lowercase': 'Minuscules',
  'category.uppercase': 'Majuscules',
  'category.digits': 'Chiffres',
  'category.symbols': 'Caractères spéciaux',
  'category.custom': 'Alphabet personnalisé',

  // Validation (shared)
  'check.invisible': (p: { label: string }) =>
    `${p.label} : les espaces et caractères invisibles ne sont pas autorisés.`,
  'check.lettersDigits': (p: { label: string; found: string }) =>
    `${p.label} : les lettres et chiffres, accentués compris, ne sont pas autorisés (${p.found}).`,
  'check.combining': (p: { label: string }) =>
    `${p.label} : les signes diacritiques isolés ne sont pas autorisés.`,
  'check.nonAscii': (p: { label: string }) =>
    `${p.label} : caractères non ASCII présents. Certains services peuvent les refuser ou les transformer.`,
  'check.emptyList': (p: { label: string }) => `${p.label} : la liste est vide.`,
  'check.maxChars': (p: { label: string; max: number }) =>
    `${p.label} : ${p.max} caractères maximum.`,
  'check.lengthRange': (p: { min: number; max: number }) =>
    `La longueur doit être un entier entre ${p.min} et ${p.max}.`,
  'check.wordCountRange': (p: { min: number; max: number }) =>
    `Le nombre de mots doit être compris entre ${p.min} et ${p.max}.`,
  'check.wordlistSmall': 'Liste de mots trop petite.',
  'check.wordlistDuplicates': 'La liste de mots contient des doublons.',
  'check.wordlistAscii': 'La liste de mots doit contenir uniquement des mots en minuscules ASCII.',

  // Random password messages
  'random.useCustomHint':
    " Pour ajouter des lettres accentuées ou d'autres lettres, utilisez l'alphabet personnalisé (options avancées).",
  'random.minInvalid': (p: { label: string }) =>
    `${p.label} : le minimum doit être un entier positif ou nul.`,
  'random.minDisabled': (p: { label: string; min: number }) =>
    `${p.label} : un minimum de ${p.min} est demandé mais la catégorie est désactivée.`,
  'random.tooManyExcluded': 'Trop de caractères à exclure.',
  'random.categoryEmpty': (p: { label: string }) =>
    `${p.label} : aucun caractère disponible après les exclusions.`,
  'random.customEmpty': 'Alphabet personnalisé : le champ est vide.',
  'random.customUseless':
    "Alphabet personnalisé : tous ses caractères sont déjà inclus ou exclus, il n'ajoute rien.",
  'random.noCategory': 'Sélectionnez au moins une catégorie de caractères.',
  'random.minSumTooLarge': (p: { total: number; length: number }) =>
    `La somme des minimums (${p.total}) dépasse la longueur du mot de passe (${p.length}).`,
  'random.unsatisfiable': 'Aucun mot de passe ne peut satisfaire ces contraintes.',

  // Passphrase messages
  'passphrase.separatorTooLong': (p: { max: number }) =>
    `Le séparateur doit contenir au plus ${p.max} caractères.`,
  'passphrase.separatorLetters': 'Le séparateur ne doit contenir ni lettres ni chiffres.',
  'passphrase.separatorInvisible': 'Le séparateur contient un caractère invisible non autorisé.',
  'passphrase.ambiguous':
    "Sans séparateur ni majuscules, des combinaisons de mots différentes peuvent produire le même résultat : l'entropie affichée est une borne supérieure.",

  // Pronounceable messages
  'pronounceable.digitCountInvalid':
    'Chiffres : le nombre doit être un entier supérieur ou égal à 1.',
  'pronounceable.symbolCountInvalid':
    'Caractères spéciaux : le nombre doit être un entier supérieur ou égal à 1.',
  'pronounceable.noConsonant': 'Toutes les consonnes sont exclues.',
  'pronounceable.noVowel': 'Toutes les voyelles sont exclues.',
  'pronounceable.noDigit': 'Tous les chiffres sont exclus.',
  'pronounceable.noSymbol': 'Aucun caractère spécial disponible.',
  'pronounceable.tooManyExtras': (p: { min: number }) =>
    `Trop de chiffres et de caractères spéciaux : il faut au moins ${p.min} lettres.`,
} satisfies Record<string, string | ((params: never) => string)>;
