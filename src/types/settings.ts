export interface RandomPasswordOptions {
  length: number;
  lowercase: boolean;
  uppercase: boolean;
  digits: boolean;
  symbols: boolean;
  /** Allowed special characters. */
  symbolSet: string;
  useCustomAlphabet: boolean;
  /** Extra characters added to the pool. */
  customAlphabet: string;
  excludeAmbiguous: boolean;
  /** Characters removed from every category. */
  excludeChars: string;
  minLowercase: number;
  minUppercase: number;
  minDigits: number;
  minSymbols: number;
}
