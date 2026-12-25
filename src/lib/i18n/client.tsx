"use client";

import { createContext, useCallback, useContext } from "react";
import { fill, type Locale, type Vars } from "./format";

type Messages = Record<string, string>;
const LocaleContext = createContext<{ locale: Locale; messages?: Messages }>({ locale: "en" });

type LocaleProviderProps = { locale: Locale; messages?: Messages; children: React.ReactNode };

export const LocaleProvider = ({ locale, messages, children }: LocaleProviderProps) => (
  <LocaleContext.Provider value={{ locale, messages }}>{children}</LocaleContext.Provider>
);

export const useLocale = () => useContext(LocaleContext).locale;

/** Translate function for client components. */
export const useT = () => {
  const { messages } = useContext(LocaleContext);
  return useCallback(
    <T,>(text: T, vars?: Vars): T => {
      if (typeof text !== "string") return text;
      const known = messages && Object.hasOwn(messages, text) ? messages[text] : text;
      return fill(known, vars) as T;
    },
    [messages]
  );
};
