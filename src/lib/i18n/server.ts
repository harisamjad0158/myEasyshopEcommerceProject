import { cookies } from "next/headers";
import { LOCALE_COOKIE, toLocale, translate, type Locale } from "./translate";

export const getLocale = async (): Promise<Locale> => toLocale((await cookies()).get(LOCALE_COOKIE)?.value);

/** Translate function for server components. */
export const getT = async () => {
  const locale = await getLocale();
  return <T,>(text: T, vars?: Parameters<typeof translate>[2]): T => translate(locale, text, vars) as T;
};
