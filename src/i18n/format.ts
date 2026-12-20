import type { Locale } from "./config";

// Fills {name} placeholders: format("Upvote {name}", { name: "Blend" }).
export function format(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export type PluralForms = { one: string; other: string };

// "{count} projects" with the plural rule and number format of the locale.
export function plural(lang: Locale, count: number, forms: PluralForms) {
  const rule = new Intl.PluralRules(lang).select(count);
  const template = rule === "one" ? forms.one : forms.other;
  return format(template, { count: new Intl.NumberFormat(lang).format(count) });
}
