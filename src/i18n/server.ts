import { notFound } from "next/navigation";
import { lang as langParam } from "next/root-params";
import { hasLocale, type Locale } from "./config";
import { getDictionary, type Dictionary } from "./dictionaries";

export type I18n = { lang: Locale; dict: Dictionary };

// Active locale and dictionary for Server Components, read from the [lang]
// root segment. Not available in Server Actions or Route Handlers: those
// receive the locale from a form field or the path instead.
export async function getI18n(): Promise<I18n> {
  const value = await langParam();
  if (!hasLocale(value)) notFound();
  return { lang: value, dict: getDictionary(value) };
}
