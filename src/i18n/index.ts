/**
 * Minimal, dependency-free internationalization.
 *
 * Every message comes from a typed catalogue (French for now), so that the
 * DOM-free core engine produces its messages with `t()`.
 */
import { fr } from './fr';

type Messages = typeof fr;
export type MessageKey = keyof Messages;
type Params<K extends MessageKey> = Messages[K] extends (params: infer P) => string
  ? [params: P]
  : [];

/** Message of the catalogue, with its parameters if it takes any. */
export function t<K extends MessageKey>(key: K, ...params: Params<K>): string {
  const entry: unknown = fr[key];
  if (typeof entry === 'function') return (entry as (p: unknown) => string)(params[0]);
  return entry as string;
}
