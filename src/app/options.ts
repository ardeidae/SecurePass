import type { RandomPasswordOptions } from '../types/settings';

/**
 * Minimums of disabled categories are ignored: their inputs are disabled in the
 * interface, so a leftover value must not make the configuration impossible.
 * The core engine still rejects such a combination when called directly.
 */
export function effectiveRandomOptions(options: RandomPasswordOptions): RandomPasswordOptions {
  return {
    ...options,
    minLowercase: options.lowercase ? options.minLowercase : 0,
    minUppercase: options.uppercase ? options.minUppercase : 0,
    minDigits: options.digits ? options.minDigits : 0,
    minSymbols: options.symbols ? options.minSymbols : 0,
  };
}
