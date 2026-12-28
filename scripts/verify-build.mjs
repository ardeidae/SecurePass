// Verifies the production build (dist/) before publication:
// required files, CSP, no inline script/style, no third-party URL, no dangerous
// sink, no source map, a consistent service worker precache and size budgets.
// Usage: npm run build && npm run verify:build
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = 'dist';
const errors = [];
const fail = (message) => errors.push(message);

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((e) => (e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)])),
  );
  return files.flat();
}

const files = (await listFiles(DIST)).map((f) => relative(DIST, f).split(sep).join('/'));
const read = (file) => readFile(join(DIST, file), 'utf8');

// 1. Required files.
for (const required of [
  'index.html',
  'sw.js',
  'manifest.webmanifest',
  'manifest.en.webmanifest',
  'favicon.svg',
  'theme-init.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
]) {
  if (!files.includes(required)) fail(`Missing file: ${required}`);
}

// 2. HTML: CSP meta, no inline script or style.
const html = await read('index.html');
const cspMatch = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
if (!cspMatch) fail('index.html: missing CSP meta tag');
else {
  const csp = cspMatch[1].replaceAll('&#39;', "'");
  for (const directive of [
    "default-src 'none'",
    "script-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
  ]) {
    if (!csp.includes(directive)) fail(`CSP: missing directive "${directive}"`);
  }
  if (/unsafe-(inline|eval|hashes)/.test(csp)) fail('CSP: unsafe-* is forbidden');
  if (html.indexOf('Content-Security-Policy') > html.indexOf('<script')) {
    fail('CSP: the meta tag must come before the scripts');
  }
}
for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (!/\bsrc=/.test(match[1]) || match[2].trim() !== '') fail('index.html: inline script found');
}
if (/<style\b/.test(html) || /\sstyle="/.test(html)) fail('index.html: inline style found');
if (/\son[a-z]+="/.test(html)) fail('index.html: inline event handler found');

// Locale tags read by theme-init.js: listed before it, each catalogue a same-origin file of
// the build, one default language, one manifest per language other than the page's.
const pageLocale = html.match(/<html lang="([a-z]+)"/)?.[1];
const localeTags = [...html.matchAll(/<meta name="securepass-locale" ([^>]*)\/>/g)].map(
  ([, attrs]) => ({
    locale: attrs.match(/content="([a-z]+)"/)?.[1],
    catalogue: attrs.match(/data-catalogue="([^"]+)"/)?.[1],
    isDefault: /\bdata-default\b/.test(attrs),
  }),
);
if (localeTags.length < 2) fail('index.html: locale tags missing');
if (localeTags.filter((tag) => tag.isDefault).length !== 1) {
  fail('index.html: exactly one default locale expected');
}
if (html.lastIndexOf('name="securepass-locale"') > html.indexOf('theme-init.js')) {
  fail('index.html: the locale tags must come before theme-init.js');
}
for (const { locale, catalogue } of localeTags) {
  if (!locale) fail('index.html: locale tag without a valid locale');
  else if (locale === pageLocale) {
    if (catalogue) fail(`index.html: the page locale "${locale}" must not have a catalogue chunk`);
  } else {
    const file =
      catalogue?.startsWith('/') && !catalogue.startsWith('//')
        ? files.find((f) => catalogue.endsWith(`/${f}`))
        : undefined;
    if (!file) fail(`index.html: catalogue of "${locale}" missing or not a file of the build`);
    if (!files.includes(`manifest.${locale}.webmanifest`)) {
      fail(`Missing file: manifest.${locale}.webmanifest`);
    }
  }
}

// 3. Text assets: no third-party URL, no dangerous sink, no source map.
// SVG namespace, and the link to the zxcvbn-ts project (a link the user may follow, never a
// resource loaded by the page: the CSP would block it anyway).
const ALLOWED_URLS = new Set([
  'http://www.w3.org/2000/svg',
  'https://github.com/zxcvbn-ts/zxcvbn',
  'https://github.com/ardeidae/SecurePass',
]);
const textFiles = files.filter((f) => /\.(html|js|css|webmanifest|svg|json)$/.test(f));
for (const file of textFiles) {
  const content = await read(file);
  for (const [url] of content.matchAll(/https?:\/\/[a-z0-9.-]+(?:\/[\w./-]*)?/gi)) {
    const normalized = url.replace(/[.]$/, '');
    if (!ALLOWED_URLS.has(normalized)) {
      fail(`${file}: external URL "${normalized}"`);
    }
  }
  if (file.endsWith('.js')) {
    for (const [pattern, label] of [
      [/\beval\(/, 'eval()'],
      [/new Function\(/, 'new Function()'],
      [/Math\.random\(/, 'Math.random()'],
      [/\.innerHTML\s*=/, 'innerHTML'],
      [/\.outerHTML\s*=/, 'outerHTML'],
      [/document\.write\(/, 'document.write()'],
      [/console\.log\(/, 'console.log()'],
    ]) {
      if (pattern.test(content)) fail(`${file}: ${label} found`);
    }
    if (content.includes('sourceMappingURL')) fail(`${file}: source map reference`);
  }
}
if (files.some((f) => f.endsWith('.map'))) fail('Source maps present in dist/');

// 4. Service worker precache: every entry exists, every runtime file is precached.
const sw = await read('sw.js');
const manifestMatch = sw.match(/const PRECACHE_URLS = (\[[^\]]*\])/);
if (!manifestMatch) fail('sw.js: precache list not found');
else {
  const precache = JSON.parse(manifestMatch[1]);
  for (const entry of precache) {
    if (entry !== './' && !files.includes(entry)) fail(`sw.js: precached file missing "${entry}"`);
  }
  for (const file of files) {
    const runtime =
      file.startsWith('assets/') ||
      file.startsWith('icons/') ||
      /\.(js|svg|webmanifest)$/.test(file);
    if (runtime && file !== 'sw.js' && !precache.includes(file)) {
      fail(`sw.js: "${file}" is not precached (unavailable offline)`);
    }
  }
}
if (/__CACHE_VERSION__|__PRECACHE_MANIFEST__/.test(sw)) fail('sw.js: placeholders not replaced');

// 5. Size budgets (gzip) for what the first screen needs.
const entryScripts = [...html.matchAll(/<script type="module"[^>]*src="([^"]+)"/g)].map(
  (m) => m[1],
);
const entryStyles = [...html.matchAll(/<link rel="stylesheet"[^>]*href="([^"]+)"/g)].map(
  (m) => m[1],
);
const base = (process.env.BASE_PATH ?? '/').replace(/\/?$/, '/');
const gzipSize = async (url) => gzipSync(await readFile(join(DIST, url.replace(base, '')))).length;
const budgets = [
  ['Initial JavaScript', entryScripts, 30 * 1024],
  ['CSS', entryStyles, 10 * 1024],
];
for (const [label, urls, budget] of budgets) {
  if (urls.length === 0) fail(`${label}: not found in index.html`);
  let total = 0;
  for (const url of urls) total += await gzipSize(url);
  const kb = (total / 1024).toFixed(1);
  if (total > budget) fail(`${label}: ${kb} KiB gzip, over the ${budget / 1024} KiB budget`);
  else console.log(`✓ ${label}: ${kb} KiB gzip (budget ${budget / 1024} KiB)`);
}

const totalSize = (await Promise.all(files.map((f) => stat(join(DIST, f))))).reduce(
  (a, s) => a + s.size,
  0,
);
console.log(
  `✓ ${files.length} files, ${(totalSize / 1024).toFixed(0)} KiB in total (uncompressed)`,
);

if (errors.length > 0) {
  console.error(`\n✗ Build verification failed (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('✓ Build verified: CSP, no inline script, no third-party URL, complete precache.');
