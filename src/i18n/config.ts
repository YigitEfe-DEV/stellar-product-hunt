// Locale routing shared by the proxy, Server and Client Components.
// English is the default and stays unprefixed (/discover); Turkish lives
// under /tr (/tr/discover). Internally every page renders under app/[lang],
// so src/proxy.ts rewrites unprefixed paths to /en/...
// Safe to import anywhere: no server-only code, no dictionaries.

export const locales = ["en", "tr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

// Remembers an explicit language choice (set by the language switcher).
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// Each language named in itself, for the language switcher.
export const localeNames: Record<Locale, string> = { en: "English", tr: "Türkçe" };

// Open Graph locale codes.
export const ogLocales: Record<Locale, string> = { en: "en_US", tr: "tr_TR" };

export function hasLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function toLocale(value: unknown): Locale {
  return hasLocale(value) ? value : defaultLocale;
}

// The locale a public path belongs to: "/tr/discover" -> "tr", "/discover" -> "en".
export function localeFromPath(path: string): Locale {
  const first = path.split(/[/?#]/)[1];
  return first === "tr" ? "tr" : defaultLocale;
}

// Removes a locale prefix: "/tr/discover" -> "/discover", "/en" -> "/".
// Accepts both public and internal (/en/...) paths.
export function stripLocale(pathname: string): string {
  const match = /^\/(en|tr)(?=\/|$)/.exec(pathname);
  if (!match) return pathname || "/";
  return pathname.slice(match[0].length) || "/";
}

// Public URL of an internal path in a locale. Use it for every internal
// link and redirect. Query strings and hashes are kept:
// localizePath("tr", "/discover?q=x#discover") -> "/tr/discover?q=x#discover"
// localizePath("en", "/discover") -> "/discover"
export function localizePath(lang: Locale, path: string): string {
  if (!path.startsWith("/")) return path;
  const index = path.search(/[?#]/);
  const pathname = stripLocale(index === -1 ? path : path.slice(0, index));
  const rest = index === -1 ? "" : path.slice(index);
  if (lang === defaultLocale) return `${pathname}${rest}`;
  return `/${lang}${pathname === "/" ? "" : pathname}${rest}`;
}

// Canonical and hreflang links for a page, for the Metadata API.
// `path` is the locale-free path, such as "/discover".
export function localeAlternates(lang: Locale, path: string) {
  return {
    canonical: localizePath(lang, path),
    languages: {
      en: localizePath("en", path),
      tr: localizePath("tr", path),
      "x-default": localizePath(defaultLocale, path),
    },
  };
}

// First supported language in an Accept-Language header, by q-value.
// "tr-TR,tr;q=0.9,en;q=0.8" -> "tr". Returns null when none match.
export function matchAcceptLanguage(header: string | null): Locale | null {
  if (!header) return null;
  const ranges = header
    .split(",")
    .map((part, order) => {
      const [tag, ...params] = part.trim().split(";");
      const qParam = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const q = qParam ? Number.parseFloat(qParam.slice(2)) : 1;
      return { base: tag.trim().toLowerCase().split("-")[0], q: Number.isFinite(q) ? q : 0, order };
    })
    .filter((range) => range.base && range.q > 0)
    .sort((a, b) => b.q - a.q || a.order - b.order);
  for (const range of ranges) {
    if (hasLocale(range.base)) return range.base;
  }
  return null;
}
