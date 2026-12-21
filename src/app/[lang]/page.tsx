import type { Metadata } from "next";
import { Comet } from "@/components/space/Comet";
import { ShootingStars } from "@/components/space/ShootingStars";
import type { OrbitProject } from "@/components/space/OrbitSystem";
import { OrbitHero } from "@/components/space/orbit3d/OrbitHero";
import { StarField } from "@/components/space/StarField";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { categoryLabel } from "@/lib/projects/catalog";
import { projects } from "@/lib/projects/repository";
import { siteConfig } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getI18n();
  return { alternates: localeAlternates(lang, "/") };
}

// Entry page: projects orbit the Stellar mark. Hovering a project previews
// it; the mark leads into the directory at /discover. A comet carrying the
// product name crosses the sky now and then.
export default async function OrbitLanding() {
  const { lang, dict } = await getI18n();
  const allProjects = await projects.listProjects();
  const orbiting: OrbitProject[] = [...allProjects]
    .sort((a, b) => a.name.localeCompare(b.name, lang))
    .map((project) => ({
      slug: project.slug,
      name: project.name,
      shortDescription: project.shortDescription,
      logo: project.logo,
      status: project.status,
      categoryLabel: categoryLabel(dict, project.category),
      tags: project.tags,
    }));

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    description: dict.meta.description,
    url: `${siteConfig.url}${localizePath(lang, "/")}`,
    inLanguage: lang,
  };

  return (
    <section className="orbit-landing" aria-labelledby="orbit-title">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <StarField count={140} seed={11} />
      <ShootingStars />
      <Comet />
      <div className="orbit-intro container">
        <p className="eyebrow">{dict.landing.eyebrow}</p>
        <h1 id="orbit-title">{dict.landing.title}</h1>
        <p className="orbit-hint orbit-hint-pointer">{dict.landing.hintPointer}</p>
        <p className="orbit-hint orbit-hint-touch">{dict.landing.hintTouch}</p>
      </div>
      <OrbitHero projects={orbiting} centerHref={localizePath(lang, "/discover")} />
    </section>
  );
}
