import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

// Indexable pages only. Project pages are added once they carry full,
// team-submitted listings (they are noindex while they are seed listings).
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteConfig.url}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${siteConfig.url}/discover`, changeFrequency: "daily", priority: 0.9 },
  ];
}
