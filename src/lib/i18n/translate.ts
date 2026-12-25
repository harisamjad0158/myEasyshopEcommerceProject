import { DE } from "./de";
import { DE_PRODUCTS } from "./products.de";
import { fill, type Locale, type Vars } from "./format";

export * from "./format";

/** English text is the key; text without a German entry is shown unchanged. */
export function translate(locale: Locale, text: string, vars?: Vars): string;
export function translate<T>(locale: Locale, text: T, vars?: Vars): T;
export function translate(locale: Locale, text: unknown, vars?: Vars): unknown {
  if (typeof text !== "string") return text;
  return fill(locale === "de" ? DE.get(text) ?? DE_PRODUCTS.get(text) ?? text : text, vars);
}

/** The dictionary the browser needs; English visitors do not download one. */
export const messagesFor = (locale: Locale): Record<string, string> | undefined =>
  locale === "de" ? { ...Object.fromEntries(DE_PRODUCTS), ...Object.fromEntries(DE) } : undefined;
