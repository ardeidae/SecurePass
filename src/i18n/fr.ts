/**
 * French messages (reference catalogue: `en.ts` must provide the same keys).
 *
 * Static texts of index.html are written in French in the page itself and must
 * match this catalogue (checked by tests/unit/i18n.test.ts). Inline markup is
 * limited to **bold** and `code`, rendered with DOM nodes (never as HTML).
 */
const NBSP = '\u00a0';

export const fr = {
  // Document
  'meta.title': 'SecurePass – Générateur de mots de passe local et sécurisé',
  'meta.description':
    'Générez des mots de passe, phrases secrètes et mots de passe prononçables robustes, 100 % dans votre navigateur : sans serveur, sans tracking, utilisable hors ligne.',

  // Language selector
  'locale.label': 'Langue de l’interface',

  // Header
  'header.skip': 'Aller au générateur',
  'header.home': 'SecurePass, accueil',
  'theme.group': 'Thème',
  'theme.light': 'Clair',
  'theme.lightTitle': 'Thème clair',
  'theme.dark': 'Sombre',
  'theme.darkTitle': 'Thème sombre',
  'theme.auto': 'Automatique',
  'theme.autoTitle': 'Thème automatique (système)',
  'install.label': 'Installer',
  'install.title': 'Installer l’application',
  'install.titleIos': 'Installer sur l’écran d’accueil',
  'privacy.open': 'Confidentialité',

  // Page
  'page.title': 'Générateur de mots de passe',
  'page.lead': `100 % local${NBSP}: rien n'est envoyé, rien n'est enregistré. Fonctionne hors ligne.`,
  'result.heading': 'Résultat',
  'tabs.label': 'Mode de génération',
  'tabs.random': 'Aléatoire',
  'tabs.passphrase': 'Phrase secrète',
  'tabs.username': 'Identifiant',

  // Result
  'action.show': 'Afficher',
  'action.hide': 'Masquer',
  'action.clear': 'Effacer',
  'action.copy': 'Copier',
  'action.copied': 'Copié',
  'action.generate': 'Générer',
  'action.close': 'Fermer',
  'display.empty.password': 'Aucun mot de passe',
  'display.empty.username': 'Aucun nom d’utilisateur',
  'display.emptyLabel.password': 'Aucun mot de passe généré',
  'display.emptyLabel.username': 'Aucun nom d’utilisateur généré',
  'display.generated.password': 'Mot de passe généré',
  'display.generated.username': 'Nom d’utilisateur généré',
  'display.masked.password': (p: { count: number }) => `Mot de passe masqué, ${p.count} caractères`,
  'display.masked.username': (p: { count: number }) =>
    `Nom d’utilisateur masqué, ${p.count} caractères`,
  'display.show.password': 'Afficher le mot de passe',
  'display.show.username': 'Afficher le nom d’utilisateur',
  'display.hide.password': 'Masquer le mot de passe',
  'display.hide.username': 'Masquer le nom d’utilisateur',
  'display.clear.password': 'Effacer le mot de passe',
  'display.clear.username': 'Effacer le nom d’utilisateur',
  'errors.title': 'Configuration impossible :',
  'errors.generation': 'La génération a échoué (ressource indisponible).',

  // Entropy and strength
  'entropy.title': 'Entropie théorique',
  'entropy.help':
    "Calculée sur l'espace de génération réel (contraintes comprises). Elle décrit le générateur, pas une garantie de résistance.",
  'entropy.value': (p: { bits: string; level: string }) => `≈ ${p.bits} bits · ${p.level}`,
  'entropy.level.very-weak': 'Très faible',
  'entropy.level.weak': 'Faible',
  'entropy.level.fair': 'Correcte',
  'entropy.level.strong': 'Élevée',
  'entropy.level.very-strong': 'Très élevée',
  'combinations.title': 'Combinaisons possibles',
  'combinations.help':
    "Nombre de noms différents que ces réglages peuvent produire. Un nom d'utilisateur n'est pas un secret : ce nombre indique seulement s'il est peu probable qu'il soit deviné ou déjà pris.",
  'strength.title': 'Estimation de solidité',
  'strength.zxcvbnLink': 'Projet zxcvbn-ts sur GitHub',
  'link.newTab': ' (nouvel onglet)',
  'strength.pending': 'Analyse…',
  'strength.pendingDetail': 'Analyse locale en cours…',
  'strength.unavailable': 'Estimation indisponible.',
  'strength.empty': 'Générez un mot de passe pour obtenir une estimation.',
  'strength.guessesBefore': 'Environ 10',
  'strength.guessesAfter': (p: { time: string }) =>
    ` essais estimés. Attaque hors ligne sur un hachage lent : ${p.time} (indicatif, sans garantie).`,
  'score.0': 'Faible',
  'score.1': 'Moyen',
  'score.2': 'Bon',
  'score.3': 'Fort',
  'score.4': 'Excellent',
  'note.title': 'Mode expérimental.',
  'note.body':
    "Un mot de passe prononçable est plus facile à retenir mais possède beaucoup moins d'entropie qu'un mot de passe aléatoire de même longueur. Préférez une phrase secrète pour un secret mémorisable.",

  // Settings: common
  'settings.title': 'Réglages',
  'settings.length': 'Longueur',
  'settings.lengthSlider': 'Longueur (curseur)',
  'settings.characters': 'Caractères',
  'settings.advanced': 'Options avancées',
  'settings.min': 'min.',
  'settings.count': 'nombre',
  'settings.symbolSetPossible': 'Caractères spéciaux possibles',
  'settings.words': 'Nombre de mots',
  'settings.wordsSlider': 'Nombre de mots (curseur)',
  'settings.dictionary': 'Langue du dictionnaire',
  'lang.fr': 'Français',
  'lang.en': 'Anglais',
  'lang.enEff': 'Anglais (EFF)',
  'separator.dash': 'Tiret (-)',
  'separator.underscore': 'Underscore (_)',
  'separator.dot': 'Point (.)',
  'separator.space': 'Espace',
  'separator.none': 'Aucun',
  'separator.custom': 'Personnalisé…',

  // Categories
  'category.lowercase': 'Minuscules',
  'category.uppercase': 'Majuscules',
  'category.digits': 'Chiffres',
  'category.symbols': 'Caractères spéciaux',
  'category.custom': 'Alphabet personnalisé',

  // Random
  'random.pronounceable': 'Prononçable',
  'random.pronounceableHint':
    "Syllabes faciles à lire et à dicter (expérimental, moins d'entropie à longueur égale).",
  'random.minLowercase': 'Nombre minimum de minuscules',
  'random.minUppercase': 'Nombre minimum de majuscules',
  'random.minDigits': 'Nombre minimum de chiffres',
  'random.minSymbols': 'Nombre minimum de caractères spéciaux',
  'random.excludeAmbiguous': 'Exclure les caractères ambigus',
  'random.symbolSet': 'Caractères spéciaux autorisés',
  'random.symbolHelp':
    'Symboles uniquement : les lettres et chiffres, même accentués, sont refusés. Ils comptent pour le minimum de caractères spéciaux.',
  'random.exclude': 'Caractères à exclure',
  'random.excludeHelp':
    "Sensible à la casse : exclure « a » ne retire pas « A ». L'exclusion s'applique à toutes les catégories, y compris les caractères spéciaux et l'alphabet personnalisé.",
  'random.useCustom': 'Ajouter un alphabet personnalisé',
  'random.customHelp':
    "Ajoute des caractères au tirage, par exemple des lettres accentuées (é ñ) ou, toutes catégories décochées, un jeu restreint (0123456789abcdef). Sans minimum : ces caractères ne comptent dans aucune catégorie et leur présence n'est pas garantie. Les caractères non ASCII peuvent être refusés par certains services.",
  'pool.title': 'Jeu de caractères utilisé :',
  'pool.none': 'aucun (configuration impossible)',
  'pool.summary': (p: { size: number; details: string }) =>
    `${p.size} ${p.size > 1 ? 'caractères' : 'caractère'} (${p.details})`,
  'pool.short.lowercase': 'minuscules',
  'pool.short.uppercase': 'majuscules',
  'pool.short.digits': 'chiffres',
  'pool.short.symbols': 'spéciaux',
  'pool.short.custom': 'personnalisés',

  // Pronounceable
  'pronounceable.language': 'Sonorités',
  'pronounceable.uppercase': 'Majuscules (au moins une)',
  'pronounceable.digitCount': 'Nombre de chiffres',
  'pronounceable.symbolCount': 'Nombre de caractères spéciaux',
  'pronounceable.exclude': 'Lettres ou caractères à exclure',
  'pronounceable.excludeHelp':
    'Insensible à la casse pour les lettres : exclure « a » retire aussi « A ».',
  'pronounceable.help':
    'Les syllabes alternent consonne et voyelle. Les chiffres et caractères spéciaux sont insérés entre les syllabes. Le nombre indiqué est exact.',

  // Passphrase
  'passphrase.capitalization': 'Capitalisation',
  'capitalization.lower': 'Tout en minuscules',
  'capitalization.title': 'Première lettre en majuscule',
  'capitalization.upper': 'Tout en majuscules',
  'capitalization.random': 'Aléatoire (par mot)',
  'passphrase.separator': 'Séparateur',
  'passphrase.customSeparator': 'Séparateur personnalisé',
  'passphrase.additions': 'Ajouts',
  'passphrase.addDigit': 'Ajouter un chiffre',
  'passphrase.addSymbol': 'Ajouter un caractère spécial',
  'passphrase.help': `Dictionnaires embarqués : EFF Large Wordlist (anglais) et yafrdw (français), environ 7${NBSP}770 mots chacun, soit ≈${NBSP}12,9 bits par mot.`,

  // Username
  'username.separator': 'Séparateur entre les mots',
  'username.capitalize': 'Première lettre de chaque mot en majuscule',
  'username.digits': 'Chiffres ajoutés à la fin',
  'username.help':
    "Exemple : `Lanterne4821`. Les mots viennent des mêmes dictionnaires que les phrases secrètes. Un nom d'utilisateur n'est pas un secret : utilisez-le avec un mot de passe fort.",

  // Preferences and footer
  'prefs.title': 'Préférences',
  'prefs.mask': 'Masquer le résultat au démarrage',
  'prefs.reset': 'Réinitialiser les réglages',
  'footer.local':
    'Généré dans votre navigateur avec la Web Crypto API. Aucune donnée ne quitte votre appareil.',
  'footer.license': 'Logiciel libre sous licence MIT.',
  'footer.source': 'Code source',

  // Privacy dialog
  'privacy.title': 'Confidentialité et sécurité',
  'privacy.does': "Ce que fait l'application",
  'privacy.does1':
    'Tout est calculé dans votre navigateur. Il n’y a ni serveur applicatif, ni API distante.',
  'privacy.does2':
    'L’aléa provient exclusivement de `crypto.getRandomValues()` (Web Crypto API), avec un tirage sans biais.',
  'privacy.does3':
    'Aucun mot de passe n’est enregistré : ni stockage local, ni historique, ni journal.',
  'privacy.does4':
    'Seuls vos réglages (longueur, options, thème, langue…) sont conservés dans le stockage local de votre navigateur.',
  'privacy.does5': 'Aucun cookie, aucune mesure d’audience, aucun traceur, aucune télémétrie.',
  'privacy.does6': 'Après installation, l’application fonctionne entièrement hors ligne.',
  'privacy.limits': 'Limites à connaître',
  'privacy.limit1':
    'Le masquage (••••) évite seulement les regards par-dessus l’épaule. Il ne protège pas contre une capture d’écran, un logiciel espion ou une extension malveillante.',
  'privacy.limit2':
    'Le presse-papiers est accessible aux autres applications et peut être synchronisé ou historisé par le système. Collez puis effacez-le rapidement.',
  'privacy.limit3':
    'JavaScript ne permet pas d’effacer de façon garantie une valeur de la mémoire : l’effacement retire le mot de passe de l’application, sans garantie au niveau du moteur.',
  'privacy.limit4':
    'L’entropie et l’estimation de solidité sont des indicateurs, pas des garanties. Les durées de cassage sont indicatives.',
  'privacy.limit5': 'Un appareil compromis compromet tout secret qui y est généré ou affiché.',

  // iOS installation dialog
  'ios.title': 'Installer sur iPhone ou iPad',
  'ios.intro':
    "iOS ne permet pas l'installation par un bouton. Elle se fait en deux gestes, depuis Safari (ou Chrome et Edge depuis iOS 16.4) :",
  'ios.step1':
    "Touchez le bouton **Partager**, en bas de l'écran sur iPhone ou en haut à droite sur iPad.",
  'ios.step2':
    "Choisissez **Sur l'écran d'accueil** (faites défiler la liste si besoin), puis **Ajouter**.",
  'ios.outro': "SecurePass s'ouvrira ensuite comme une application et fonctionnera hors ligne.",

  // Notifications
  'toast.generated.password': 'Nouveau mot de passe généré.',
  'toast.generated.username': 'Nouveau nom d’utilisateur généré.',
  'toast.cleared.password': 'Mot de passe effacé.',
  'toast.cleared.username': 'Nom d’utilisateur effacé.',
  'toast.copied': 'Copié dans le presse-papiers. Pensez à le vider après usage.',
  'toast.copyFailed':
    'Copie impossible : autorisez l’accès au presse-papiers ou copiez manuellement.',
  'toast.reset': 'Réglages réinitialisés.',
  'toast.installed': 'Application installée.',
  'toast.update': 'Une nouvelle version est disponible.',
  'toast.updateAction': 'Mettre à jour',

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
  'random.customEmpty':
    'Alphabet personnalisé vide : remplissez-le ou cochez au moins une catégorie de caractères.',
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

  // Username messages
  'username.wordCountRange': (p: { min: number; max: number }) =>
    `Le nombre de mots doit être compris entre ${p.min} et ${p.max}.`,
  'username.digitCountRange': (p: { max: number }) =>
    `Le nombre de chiffres doit être compris entre 0 et ${p.max}.`,
  'username.separatorInvalid': 'Séparateur non pris en charge (aucun, tiret, underscore ou point).',
  'username.ambiguous':
    'Sans séparateur ni majuscules, des combinaisons de mots différentes peuvent produire le même nom : le nombre de combinaisons affiché est une borne supérieure.',
} satisfies Record<string, string | ((params: never) => string)>;
