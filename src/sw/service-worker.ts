/// <reference lib="webworker" />
/**
 * Service worker: offline support through a versioned precache.
 *
 * - Only the static files of the build (listed at build time) are cached.
 * - Nothing is cached at runtime: no request built from user data can end up in
 *   the cache, and the application never sends secrets in requests anyway.
 * - Each build has its own cache name; old caches are deleted on activation.
 * - Non-GET and cross-origin requests are never intercepted.
 */
declare const __PRECACHE_MANIFEST__: string[];
declare const __CACHE_VERSION__: string;

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE_PREFIX = 'securepass-';
const CACHE_NAME = `${CACHE_PREFIX}${__CACHE_VERSION__}`;
const scope = sw.registration.scope;
const SHELL_URL = new URL('./', scope).href;
// Hosts may send `Vary: Origin`; module scripts carry an Origin header, the precache
// requests do not. Static build files do not vary, so Vary is ignored.
const MATCH_OPTIONS: CacheQueryOptions = { ignoreVary: true };
const PRECACHE_URLS = __PRECACHE_MANIFEST__.map((path) => new URL(path, scope).href);

sw.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))),
      ),
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => sw.clients.claim()),
  );
});

sw.addEventListener('message', (event: ExtendableMessageEvent) => {
  const data: unknown = event.data;
  if (
    typeof data === 'object' &&
    data !== null &&
    (data as { type?: unknown }).type === 'SKIP_WAITING'
  ) {
    void sw.skipWaiting();
  }
});

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== sw.location.origin || !request.url.startsWith(scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches
        .open(CACHE_NAME)
        .then((cache) => cache.match(SHELL_URL, MATCH_OPTIONS))
        .then((cached) => cached ?? fetch(request)),
    );
    return;
  }

  event.respondWith(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.match(url.href, MATCH_OPTIONS))
      .then((cached) => cached ?? fetch(request)),
  );
});
