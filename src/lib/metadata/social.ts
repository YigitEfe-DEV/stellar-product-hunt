import type { Metadata } from "next";
import { locales, localizePath, ogLocales, type Locale } from "@/i18n/config";
import { siteConfig } from "@/lib/site";

type SocialMetadataInput = {
  title: string;
  description: string;
  path: string;
  images?: NonNullable<Metadata["openGraph"]>["images"];
};

// Child metadata replaces nested Open Graph and Twitter objects wholesale, so
// every page that sets a title/description should use this complete payload.
export function socialMetadata(lang: Locale, { title, description, path, images }: SocialMetadataInput) {
  const resolvedTitle = `${title} · ${siteConfig.name}`;
  const image = `/${lang}/opengraph-image/default`;
  const alternateLocale = locales
    .filter((other) => other !== lang)
    .map((other) => ogLocales[other]);

  return {
    openGraph: {
      type: "website" as const,
      siteName: siteConfig.name,
      title: resolvedTitle,
      description,
      url: localizePath(lang, path),
      locale: ogLocales[lang],
      alternateLocale,
      images: images ?? [image],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: resolvedTitle,
      description,
      images: images ?? [image],
    },
  } satisfies Pick<Metadata, "openGraph" | "twitter">;
}
