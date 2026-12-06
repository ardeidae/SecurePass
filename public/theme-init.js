// Applies the saved theme before the first paint, to avoid a flash of the wrong theme.
// Served as an external file because the Content Security Policy forbids inline scripts.
// The storage key must match STORAGE_KEY in src/services/settings-storage.ts.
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
})();
