import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { transformWithOxc, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { cspMeta, securityHeaders } from './config/security-headers.ts';
import { DEFAULT_LOCALE, LOCALES, PAGE_LOCALE } from './src/i18n/locales.ts';

/** Base path, e.g. `/SecurePass/` for GitHub Pages project sites. */
function resolveBase(): string {
  const raw = process.env.BASE_PATH ?? '/';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? listFiles(path) : Promise.resolve([path]);
    }),
  );
  return nested.flat();
}

/** Injects the Content Security Policy <meta> tag in the production HTML. */
function cspPlugin(): Plugin {
  return {
    name: 'securepass:csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: cspMeta },
          injectTo: 'head-prepend',
        },
      ],
    },
  };
}

/**
 * Lists the supported locales in the page for public/theme-init.js, which runs before
 * the application: one `<meta name="securepass-locale">` per locale, with the URL of
 * its catalogue chunk, so that the script can preload the one of the detected language.
 */
function localesPlugin(): Plugin {
  let base = '/';
  return {
    name: 'securepass:locales',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const tags = LOCALES.map((locale) => {
          let tag = `<meta name="securepass-locale" content="${locale}"`;
          if (locale === DEFAULT_LOCALE) tag += ' data-default';
          // In development there is no bundle: nothing to preload.
          if (ctx.bundle && locale !== PAGE_LOCALE) {
            const chunk = Object.values(ctx.bundle).find(
              (output) =>
                output.type === 'chunk' &&
                output.isDynamicEntry &&
                output.facadeModuleId?.endsWith(`/src/i18n/${locale}.ts`),
            );
            if (!chunk) throw new Error(`No separate chunk for the "${locale}" catalogue.`);
            tag += ` data-catalogue="${base}${chunk.fileName}"`;
          }
          return `${tag} />`;
        });
        // Before theme-init.js, which reads them as soon as it runs.
        // Optional comment line, then the script tag.
        const script =
          /^([ \t]*)(?:<!--.*-->\n[ \t]*)?<script src="[^"]*theme-init\.js"><\/script>/m;
        const match = script.exec(html);
        if (!match) throw new Error('index.html must load theme-init.js.');
        const indent = match[1] ?? '';
        return html.replace(script, `${tags.map((tag) => `${indent}${tag}\n`).join('')}$&`);
      },
    },
  };
}

/** Builds sw.js with the precache manifest and a content-based cache version. */
function serviceWorkerPlugin(): Plugin {
  let publicDir = 'public';
  return {
    name: 'securepass:service-worker',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    async generateBundle(_options, bundle) {
      const hash = createHash('sha256');
      const files = new Set<string>();
      for (const [fileName, output] of Object.entries(bundle)) {
        if (fileName.endsWith('.map')) continue;
        if (fileName === 'index.html') continue; // Served as the app shell './'.
        files.add(fileName);
        hash.update(fileName);
        hash.update(output.type === 'chunk' ? output.code : output.source);
      }
      for (const path of await listFiles(publicDir)) {
        const fileName = relative(publicDir, path).split(sep).join('/');
        if (fileName.startsWith('.')) continue;
        files.add(fileName);
        hash.update(fileName);
        hash.update(await readFile(path));
      }
      const html = bundle['index.html'];
      if (html?.type === 'asset') hash.update(html.source);

      const manifest = ['./', ...[...files].sort()];
      const source = await readFile('src/sw/service-worker.ts', 'utf8');
      const { code } = await transformWithOxc(source, 'service-worker.ts', { lang: 'ts' });
      const version = hash.digest('hex').slice(0, 16);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: code
          .replace('__PRECACHE_MANIFEST__', JSON.stringify(manifest))
          .replace('__CACHE_VERSION__', JSON.stringify(version)),
      });
    },
  };
}

export default defineConfig({
  base: resolveBase(),
  plugins: [cspPlugin(), localesPlugin(), serviceWorkerPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0,
    reportCompressedSize: true,
  },
  worker: { format: 'es' },
  preview: {
    port: 4173,
    strictPort: true,
    headers: securityHeaders,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
  },
});
