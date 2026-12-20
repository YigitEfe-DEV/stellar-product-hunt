import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero } from "@/components/home/Hero";
import { SubmitProjectCta } from "@/components/home/SubmitProjectCta";
import {
  ProjectDiscovery,
  ProjectDiscoveryFallback,
} from "@/components/projects/ProjectDiscovery";
import { projects } from "@/lib/projects/repository";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteConfig.name,
  description: siteConfig.description,
  url: siteConfig.url,
};

export default async function Home() {
  const allProjects = await projects.listProjects();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <Hero />
      <section className="discover container" id="discover" aria-labelledby="discover-title">
        <div className="section-heading">
          <div>
            <h2 id="discover-title">Stellar projects</h2>
          </div>
          <p className="seed-note">
            <b>Seed listings</b> added from public information. Upvotes are kept in this browser
            until account voting launches.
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
