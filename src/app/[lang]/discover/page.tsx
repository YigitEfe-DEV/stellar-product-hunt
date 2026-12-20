import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero } from "@/components/home/Hero";
import { SubmitProjectCta } from "@/components/home/SubmitProjectCta";
import {
  ProjectDiscovery,
  ProjectDiscoveryFallback,
} from "@/components/projects/ProjectDiscovery";
import { localeAlternates } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { projects } from "@/lib/projects/repository";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.discover.metaTitle,
    description: dict.meta.description,
    alternates: localeAlternates(lang, "/discover"),
    openGraph: {
      title: dict.discover.metaTitle,
      description: dict.meta.description,
      url: localeAlternates(lang, "/discover").canonical,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: dict.discover.metaTitle,
      description: dict.meta.description,
    },
  };
}

export default async function DiscoverPage() {
  const { dict } = await getI18n();
  const allProjects = await projects.listProjects();

  return (
    <>
      <Hero />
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
        <Suspense fallback={<ProjectDiscoveryFallback projects={allProjects} />}>
          <ProjectDiscovery projects={allProjects} />
        </Suspense>
        <SubmitProjectCta />
      </section>
    </>
  );
}
