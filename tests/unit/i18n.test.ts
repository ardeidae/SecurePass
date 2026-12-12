// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fr } from '../../src/i18n/fr';
import { t } from '../../src/i18n';
import { applyStaticTranslations, parseInline, plainText } from '../../src/i18n/dom';

const html = readFileSync('index.html', 'utf8');
const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();
const catalogue = fr as Record<string, unknown>;

function loadPage(): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('catalogue', () => {
  it('never contains HTML: only **bold** and `code` markers', () => {
    for (const value of Object.values(fr)) {
      if (typeof value === 'string') expect(value).not.toMatch(/<[a-z/]/i);
    }
  });

  it('formats parameters', () => {
    expect(t('pool.summary', { size: 1, details: '1 chiffres' })).toBe('1 caractère (1 chiffres)');
    expect(t('pool.summary', { size: 62, details: '…' })).toBe('62 caractères (…)');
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
