import { productName, productTagline } from "@/lib/brand";

// Site identity and canonical origin. SITE_URL is server-only; on Vercel the
// production URL is used when it is not set. Without either, the site is
// marked noindex so preview or local builds are never indexed.
function resolveSiteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return null;
}

const configuredUrl = resolveSiteUrl();

export const siteConfig = {
  name: productName,
  title: `${productName} — ${productTagline}`,
  description:
    "A community directory of Stellar ecosystem projects and the builders behind them. " +
    "Browse by category, upvote what you use and list your own project.",
  url: configuredUrl ?? "http://localhost:3000",
  indexable: configuredUrl !== null,
};
