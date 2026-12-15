// Applies the saved theme and language before the first paint, to avoid a flash of the
// wrong theme or of French text for English readers.
// Served as an external file because the Content Security Policy forbids inline scripts.
// The storage key must match STORAGE_KEY in src/services/settings-storage.ts, and the
// language detection must match detectLocale() in src/i18n/index.ts.
(function () {
  var root = document.documentElement;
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
  if (locale !== 'fr' && locale !== 'en') {
    locale = 'en';
    var languages = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < languages.length; i++) {
      var base = String(languages[i]).toLowerCase().split('-')[0];
      if (base === 'fr' || base === 'en') {
        locale = base;
        break;
      }
    }
  }
  root.lang = locale;
  // One manifest per language, so that the installed app is named in the chosen language.
  var manifest = document.querySelector('link[rel="manifest"]');
  if (manifest && locale === 'en') {
    manifest.setAttribute(
      'href',
      manifest.getAttribute('href').replace(/manifest\.webmanifest$/, 'manifest.en.webmanifest'),
    );
  }
  // The page is written in French: hide it until the application has translated it
  // (src/app/app.ts removes the class). Shown anyway after 3 s if the script fails.
  if (locale !== 'fr') {
    root.classList.add('i18n-pending');
    setTimeout(function () {
      root.classList.remove('i18n-pending');
    }, 3000);
  }
})();
