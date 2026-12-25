export const LOCALES = ["en", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "lang";

export const toLocale = (value: string | undefined): Locale => (value === "de" ? "de" : "en");

export type Vars = Record<string, string | number | null | undefined>;

/** Fills {name} placeholders; unknown names stay visible. */
export const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name] ?? "") : match)) : text;
