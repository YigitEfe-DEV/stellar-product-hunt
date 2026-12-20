import type { MetadataRoute } from "next";
import { locales, localeAlternates, localizePath } from "@/i18n/config";
import { projects } from "@/lib/projects/repository";
import { siteConfig } from "@/lib/site";

const absolute = (path: string) => `${siteConfig.url}${path}`;

// Indexable pages only, in every locale, each listing its translations.
// Seed project pages stay out of the sitemap (noindex while thin); submitted
// project pages are added automatically once published.
const staticPages: { path: string; changeFrequency: "weekly" | "daily"; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/discover", changeFrequency: "daily", priority: 0.9 },
  { path: "/ambassador", changeFrequency: "weekly", priority: 0.6 },
];

function localizedEntries(
  path: string,
  changeFrequency: "weekly" | "daily",
  priority: number,
  lastModified?: Date,
): MetadataRoute.Sitemap {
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
    ...(lastModified ? { lastModified } : {}),
    alternates,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const submitted = await projects.listSubmittedProjects();
  return [
    ...staticPages.flatMap(({ path, changeFrequency, priority }) =>
      localizedEntries(path, changeFrequency, priority),
    ),
    ...submitted.flatMap((project) =>
      localizedEntries(
        `/projects/${project.slug}`,
        "weekly",
        0.8,
        project.updatedAt ? new Date(project.updatedAt) : undefined,
      ),
    ),
  ];
}
