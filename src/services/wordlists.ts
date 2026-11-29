import type { WordlistLanguage } from '../types/settings';

/**
 * Word lists are bundled as separate chunks and loaded on demand. They are part
 * of the build and precached by the service worker: never fetched from a third party.
 */
const cache = new Map<WordlistLanguage, Promise<readonly string[]>>();

export function loadWordlist(language: WordlistLanguage): Promise<readonly string[]> {
  let promise = cache.get(language);
  if (!promise) {
    promise = (
      language === 'fr' ? import('../data/wordlists/fr.json') : import('../data/wordlists/en.json')
    ).then((module) => Object.freeze([...module.default]));
    cache.set(language, promise);
    promise.catch(() => cache.delete(language));
  }
  return promise;
}
