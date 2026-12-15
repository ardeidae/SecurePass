/**
 * Applies the catalogue to the static markup.
 *
 *  - `data-i18n="key"`: the element's content is replaced by the message;
 *  - `data-i18n-attr="aria-label:key;title:key"`: attributes are translated.
 *
 * Messages may contain **bold** and `code`: they are rendered as <strong> and
 * <code> nodes built with textContent, never parsed as HTML.
 */
import { getLocale, hasMessage, t, type MessageKey } from './index';

const INLINE = /\*\*(.+?)\*\*|`(.+?)`/g;

/** Splits a message into text, bold and code parts. */
export function parseInline(
  text: string,
): { readonly type: 'text' | 'strong' | 'code'; readonly text: string }[] {
  const parts: { type: 'text' | 'strong' | 'code'; text: string }[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) parts.push({ type: 'text', text: text.slice(last, match.index) });
    if (match[1] !== undefined) parts.push({ type: 'strong', text: match[1] });
    else parts.push({ type: 'code', text: match[2] ?? '' });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ type: 'text', text: text.slice(last) });
  return parts;
}

/** Plain text of a message, without its inline markers. */
export function plainText(text: string): string {
  return parseInline(text)
    .map((part) => part.text)
    .join('');
}

export function renderInline(element: Element, text: string): void {
  element.replaceChildren(
    ...parseInline(text).map((part) => {
      if (part.type === 'text') return part.text;
      const node = document.createElement(part.type);
      node.textContent = part.text;
      return node;
    }),
  );
}

function message(key: string | undefined): string | null {
  if (key === undefined || !hasMessage(key)) return null;
  // Static texts never take parameters.
  return (t as (key: MessageKey) => string)(key);
}

export function applyStaticTranslations(root: Document = document): void {
  root.documentElement.lang = getLocale();
  root.title = message('meta.title') ?? root.title;
  root.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));

  for (const element of root.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const text = message(element.dataset.i18n);
    if (text !== null) renderInline(element, text);
  }
  for (const element of root.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    for (const pair of (element.dataset.i18nAttr ?? '').split(';')) {
      const [attribute, key] = pair.split(':').map((s) => s.trim());
      const text = message(key);
      if (attribute && text !== null) element.setAttribute(attribute, text);
    }
  }
}
