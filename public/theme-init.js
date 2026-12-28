// Applies the saved theme and language before the first paint, to avoid a flash of the
// wrong theme or of French text for English readers, and preloads the catalogue of the
// language so that the application does not wait for it.
// Served as an external file because the Content Security Policy forbids inline scripts.
// The storage key must match STORAGE_KEY in src/services/settings-storage.ts, and the
// language detection must match detectLocale() in src/i18n/index.ts. The supported
// locales come from the <meta name="securepass-locale"> tags written by vite.config.ts.
(function () {
  var root = document.documentElement;
  // Language the page is written in, before it is replaced by the chosen one.
  var pageLocale = root.lang;

  var catalogues = {};
  var fallback = pageLocale;
  var tags = document.querySelectorAll('meta[name="securepass-locale"]');
  for (var t = 0; t < tags.length; t++) {
    var code = tags[t].getAttribute('content');
    catalogues[code] = tags[t].getAttribute('data-catalogue');
    if (tags[t].hasAttribute('data-default')) fallback = code;
  }
  var supported = function (value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(catalogues, value);
  };

  var settings = null;
  try {
    var raw = window.localStorage.getItem('securepass.settings');
    if (raw && raw.length <= 10000) settings = JSON.parse(raw);
  } catch {
    // Storage unavailable or invalid: defaults are used.
  }
  var theme = settings && settings.theme;
  if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);

  var locale = settings && settings.locale;
  if (!supported(locale)) {
    locale = fallback;
    var languages = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < languages.length; i++) {
      var base = String(languages[i]).toLowerCase().split('-')[0];
      if (supported(base)) {
        locale = base;
        break;
      }
    }
  }
  root.lang = locale;
  if (locale === pageLocale) return;

  // The catalogue is fetched in parallel with the application, which imports it.
  var catalogue = catalogues[locale];
  if (catalogue) {
    var preload = document.createElement('link');
    preload.rel = 'modulepreload';
    preload.href = catalogue;
    document.head.appendChild(preload);
  }
  // One manifest per language, so that the installed app is named in the chosen language.
  var manifest = document.querySelector('link[rel="manifest"]');
  if (manifest) {
    manifest.setAttribute(
      'href',
      manifest
        .getAttribute('href')
        .replace(/manifest\.webmanifest$/, 'manifest.' + locale + '.webmanifest'),
    );
  }
  // The page is written in another language: hide it until the application has translated
  // it (src/app/app.ts removes the class). Shown anyway after 3 s if the script fails.
  root.classList.add('i18n-pending');
  setTimeout(function () {
    root.classList.remove('i18n-pending');
  }, 3000);
})();
