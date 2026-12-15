// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { en } from '../../src/i18n/en';
import { fr } from '../../src/i18n/fr';
import { detectLocale, getLocale, loadLocale, setLocale, t, translate } from '../../src/i18n';
import { applyStaticTranslations, parseInline, plainText } from '../../src/i18n/dom';
import { generateRandomPassword } from '../../src/core/password-generator';
import { generatePassphrase } from '../../src/core/passphrase-generator';
import { defaultSettings } from '../../src/services/settings-storage';

const html = readFileSync('index.html', 'utf8');
const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();
const catalogue = fr as Record<string, unknown>;

function loadPage(): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

beforeAll(async () => {
  await loadLocale('en');
});

afterEach(() => {
  setLocale('fr');
});

describe('catalogues', () => {
  it('have exactly the same keys and kinds of entries', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    for (const key of Object.keys(fr) as (keyof typeof fr)[]) {
      expect(typeof en[key], key).toBe(typeof fr[key]);
    }
  });

  it('never contain HTML: only **bold** and `code` markers', () => {
    for (const value of [...Object.values(fr), ...Object.values(en)]) {
      if (typeof value === 'string') expect(value).not.toMatch(/<[a-z/]/i);
    }
  });
});

describe('static page', () => {
  it('uses only keys that exist in the catalogue', () => {
    const doc = loadPage();
    for (const element of doc.querySelectorAll<HTMLElement>('[data-i18n]')) {
      expect(Object.hasOwn(catalogue, element.dataset.i18n ?? ''), element.dataset.i18n).toBe(true);
    }
  });

  it('is written in French text identical to the catalogue', () => {
    const doc = loadPage();
    for (const element of doc.querySelectorAll<HTMLElement>('[data-i18n]')) {
      const key = element.dataset.i18n ?? '';
      expect(normalize(element.textContent), key).toBe(
        normalize(plainText(String(catalogue[key]))),
      );
    }
    for (const element of doc.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
      for (const pair of (element.dataset.i18nAttr ?? '').split(';')) {
        const [attribute = '', key = ''] = pair.split(':');
        expect(element.getAttribute(attribute), key).toBe(catalogue[key]);
      }
    }
    expect(doc.title).toBe(fr['meta.title']);
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      fr['meta.description'],
    );
  });

  /** Elements whose text is not translated by data-i18n, and why. */
  function isExempt(element: Element | null): boolean {
    return (
      element?.closest(
        // Translated by the code, code samples, names, or untranslatable.
        '[data-i18n], [data-i18n-dynamic], code, [translate="no"], script, style',
      ) !== null
    );
  }

  it('leaves no visible text untranslated', () => {
    const doc = loadPage();
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    const untranslated: string[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = normalize(node.textContent ?? '');
      if (text === '' || text === '–') continue; // Placeholders filled by the code.
      if (!isExempt(node.parentElement)) untranslated.push(text);
    }
    expect(untranslated).toEqual([]);
  });

  it('leaves no accessible label untranslated', () => {
    const doc = loadPage();
    const untranslated: string[] = [];
    for (const attribute of ['aria-label', 'title', 'placeholder']) {
      for (const element of doc.body.querySelectorAll(`[${attribute}]`)) {
        const translated = (element.getAttribute('data-i18n-attr') ?? '').includes(`${attribute}:`);
        const byCode = element.closest('[data-i18n-dynamic]') !== null;
        // aria-label of the clear button is set by the code according to the mode.
        const byMode = element.id === 'clear-secret' && attribute === 'aria-label';
        if (!translated && !byCode && !byMode) {
          untranslated.push(`${element.outerHTML.slice(0, 60)} [${attribute}]`);
        }
      }
    }
    expect(untranslated).toEqual([]);
  });

  it('is fully translated into English', () => {
    const doc = loadPage();
    setLocale('en');
    applyStaticTranslations(doc);
    expect(doc.documentElement.lang).toBe('en');
    expect(doc.title).toBe(en['meta.title']);
    expect(normalize(doc.querySelector('h1')?.textContent ?? '')).toBe('Password generator');
    expect(doc.querySelector('#privacy-close')?.getAttribute('aria-label')).toBe('Close');
    // Inline markup becomes real elements, built without HTML parsing.
    const code = doc.querySelector('[data-i18n="privacy.does2"] code');
    expect(code?.textContent).toBe('crypto.getRandomValues()');
    // No French text left in translated elements.
    for (const element of doc.querySelectorAll<HTMLElement>('[data-i18n]')) {
      const key = element.dataset.i18n as keyof typeof fr;
      expect(normalize(element.textContent), key).toBe(normalize(plainText(en[key] as string)));
    }
  });
});

describe('inline markup', () => {
  it('splits bold and code parts', () => {
    expect(parseInline('Tap **Share**, then `x` and **Add**.')).toEqual([
      { type: 'text', text: 'Tap ' },
      { type: 'strong', text: 'Share' },
      { type: 'text', text: ', then ' },
      { type: 'code', text: 'x' },
      { type: 'text', text: ' and ' },
      { type: 'strong', text: 'Add' },
      { type: 'text', text: '.' },
    ]);
    expect(plainText('**a** `b` c')).toBe('a b c');
  });

  it('renders markup characters as text, never as HTML', () => {
    document.body.replaceChildren();
    const element = document.createElement('p');
    element.dataset.i18n = 'privacy.does2';
    document.body.append(element);
    applyStaticTranslations();
    expect(element.querySelectorAll('*')).toHaveLength(1);
    expect(element.querySelector('code')?.textContent).toBe('crypto.getRandomValues()');
  });
});

describe('locale detection', () => {
  it('uses the first supported browser language, English otherwise', () => {
    expect(detectLocale(['fr-CA', 'en'])).toBe('fr');
    expect(detectLocale(['de-DE', 'fr-FR'])).toBe('fr');
    expect(detectLocale(['en-US'])).toBe('en');
    expect(detectLocale(['de-DE', 'es'])).toBe('en');
    expect(detectLocale([])).toBe('en');
    expect(detectLocale(undefined)).toBe('en');
  });

  it('translates in a given language, whatever the current one', () => {
    expect(translate('en', 'locale.label')).toBe('Interface language');
    expect(translate('fr', 'locale.label')).toBe('Langue de l’interface');
  });

  it('defaults the settings to the browser language', () => {
    Object.defineProperty(navigator, 'languages', { value: ['fr-BE'], configurable: true });
    expect(defaultSettings().locale).toBe('fr');
    Object.defineProperty(navigator, 'languages', { value: ['ja-JP'], configurable: true });
    expect(defaultSettings().locale).toBe('en');
  });
});

describe('engine messages', () => {
  const options = {
    ...defaultSettings().random,
    length: 8,
    minLowercase: 5,
    minUppercase: 5,
  };

  beforeEach(() => {
    setLocale('fr');
  });

  it('follow the current language', () => {
    const french = generateRandomPassword(options);
    expect(!french.ok && french.errors[0]).toBe(
      'La somme des minimums (12) dépasse la longueur du mot de passe (8).',
    );
    setLocale('en');
    expect(getLocale()).toBe('en');
    const english = generateRandomPassword(options);
    expect(!english.ok && english.errors[0]).toBe(
      'The sum of the minimums (12) exceeds the password length (8).',
    );
    const passphrase = generatePassphrase({ ...defaultSettings().passphrase, separator: 'x' }, [
      'alpha',
      'bravo',
    ]);
    expect(!passphrase.ok && passphrase.errors).toContain(
      'The separator must contain neither letters nor digits.',
    );
  });

  it('format parameters in both languages', () => {
    expect(t('pool.summary', { size: 1, details: '1 chiffres' })).toBe('1 caractère (1 chiffres)');
    setLocale('en');
    expect(t('pool.summary', { size: 62, details: '…' })).toBe('62 characters (…)');
    expect(t('check.invisible', { label: 'Special characters' })).toBe(
      'Special characters: spaces and invisible characters are not allowed.',
    );
  });
});
