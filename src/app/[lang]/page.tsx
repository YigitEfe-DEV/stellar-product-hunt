import type { Metadata } from "next";
import { Comet } from "@/components/space/Comet";
import { ShootingStars } from "@/components/space/ShootingStars";
import { StarField } from "@/components/space/StarField";
import { UniverseHero } from "@/components/space/landing3d/UniverseHero";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { siteConfig } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getI18n();
  return { alternates: localeAlternates(lang, "/") };
}

// Entry page: the Stellar mark floats in a universe (nebula, stars, a spiral
// galaxy, a sun); the mark leads into the directory at /discover. A comet
// carrying the product name crosses the sky now and then.
export default async function UniverseLanding() {
  const { lang, dict } = await getI18n();

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    description: dict.meta.description,
    url: `${siteConfig.url}${localizePath(lang, "/")}`,
    inLanguage: lang,
  };

  return (
    <section className="universe-landing" aria-labelledby="universe-title">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <StarField count={140} seed={11} />
      <ShootingStars />
      <Comet />
      <div className="universe-intro container">
        <p className="eyebrow">{dict.landing.eyebrow}</p>
        <h1 id="universe-title">{dict.landing.title}</h1>
        <p className="universe-hint">{dict.landing.hint}</p>
      </div>
      <UniverseHero centerHref={localizePath(lang, "/discover")} />
    </section>
  );
}
