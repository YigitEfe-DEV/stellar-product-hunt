import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero } from "@/components/home/Hero";
import { SubmitProjectCta } from "@/components/home/SubmitProjectCta";
import { FeaturedProjects } from "@/components/projects/FeaturedProjects";
import {
  ProjectDiscovery,
  ProjectDiscoveryFallback,
} from "@/components/projects/ProjectDiscovery";
import { localeAlternates } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { featuredProjects } from "@/lib/projects/discovery";
import { getDirectoryTimestamp, projects } from "@/lib/projects/repository";
import { socialMetadata } from "@/lib/metadata/social";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.discover.metaTitle,
    description: dict.meta.description,
    alternates: localeAlternates(lang, "/discover"),
    ...socialMetadata(lang, {
      title: dict.discover.metaTitle,
      description: dict.meta.description,
      path: "/discover",
    }),
  };
}

export default async function DiscoverPage() {
  const { lang, dict } = await getI18n();
  const [allProjects, nowMs] = await Promise.all([
    projects.listProjects(),
    getDirectoryTimestamp(),
  ]);
  const featured = featuredProjects(allProjects, lang);

  return (
    <>
      <Hero />
      {featured.length > 0 ? <FeaturedProjects projects={featured} /> : null}
      <section className="discover container" id="discover" aria-labelledby="discover-title">
        <div className="section-heading">
          <div>
            <h2 id="discover-title">{dict.discover.heading}</h2>
          </div>
          <p className="seed-note">
            <b>{dict.discover.seedNoteTitle}</b>
            {dict.discover.seedNoteBody}
          </p>
        </div>
        <Suspense fallback={<ProjectDiscoveryFallback projects={allProjects} nowMs={nowMs} />}>
          <ProjectDiscovery projects={allProjects} nowMs={nowMs} />
        </Suspense>
        <SubmitProjectCta />
      </section>
    </>
  );
}
