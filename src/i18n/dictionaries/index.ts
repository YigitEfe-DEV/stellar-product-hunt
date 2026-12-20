import type { Locale } from "../config";
import { en, type Dictionary } from "./en";
import { tr } from "./tr";

export type { Dictionary };

// Both dictionaries are plain data. Import this module from server code only
// (Server Components, Server Actions, metadata); Client Components read the
// active dictionary from useI18n() so only one language ships to the browser.
const dictionaries: Record<Locale, Dictionary> = { en, tr };

export function getDictionary(lang: Locale): Dictionary {
  return dictionaries[lang];
}
