import type { MetadataRoute } from "next";
import { locales, localeAlternates, localizePath } from "@/i18n/config";
import { siteConfig } from "@/lib/site";

const absolute = (path: string) => `${siteConfig.url}${path}`;

// Indexable pages only, in every locale, each listing its translations.
// Project pages are added once they carry full, team-submitted listings
// (they are noindex while they are seed listings).
const pages: { path: string; changeFrequency: "weekly" | "daily"; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/discover", changeFrequency: "daily", priority: 0.9 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.flatMap(({ path, changeFrequency, priority }) => {
    const { languages } = localeAlternates("en", path);
    const alternates = {
      languages: Object.fromEntries(
        Object.entries(languages).map(([lang, href]) => [lang, absolute(href)]),
      ),
    };
    return locales.map((lang) => ({
      url: absolute(localizePath(lang, path)),
      changeFrequency,
      priority,
      alternates,
    }));
  });
}
