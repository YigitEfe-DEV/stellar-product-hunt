"use client";

import { useI18n } from "@/i18n/client";

// Server Actions cannot read the [lang] root param: forms send the page
// locale so messages and redirects stay in the visitor's language.
export function LocaleField() {
  const { lang } = useI18n();
  return <input type="hidden" name="lang" value={lang} />;
}
