import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero } from "@/components/home/Hero";
import { SubmitProjectCta } from "@/components/home/SubmitProjectCta";
import {
  ProjectDiscovery,
  ProjectDiscoveryFallback,
} from "@/components/projects/ProjectDiscovery";
import { projects } from "@/lib/projects/repository";

export const metadata: Metadata = {
  title: "Discover projects",
  alternates: { canonical: "/discover" },
};

export default async function DiscoverPage() {
  const allProjects = await projects.listProjects();

  return (
    <>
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
