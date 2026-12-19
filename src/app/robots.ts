import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

// Auth and form pages use a noindex meta tag instead of Disallow, so
// crawlers can read it. Only the auth callback handler is blocked.
export default function robots(): MetadataRoute.Robots {
  if (!siteConfig.indexable) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/auth/" },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
