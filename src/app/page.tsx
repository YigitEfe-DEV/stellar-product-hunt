import { ShootingStars } from "@/components/space/ShootingStars";
import type { OrbitProject } from "@/components/space/OrbitSystem";
import { OrbitHero } from "@/components/space/orbit3d/OrbitHero";
import { StarField } from "@/components/space/StarField";
import { categoryLabel } from "@/lib/projects/catalog";
import { projects } from "@/lib/projects/repository";
import { siteConfig } from "@/lib/site";

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteConfig.name,
  description: siteConfig.description,
  url: siteConfig.url,
};

// Entry page: projects orbit a black hole. Hovering a project previews it;
// the black hole leads into the directory at /discover.
export default async function OrbitLanding() {
  const allProjects = await projects.listProjects();
  const orbiting: OrbitProject[] = [...allProjects]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((project) => ({
      slug: project.slug,
      name: project.name,
      shortDescription: project.shortDescription,
      logo: project.logo,
      status: project.status,
      categoryLabel: categoryLabel(project.category),
      tags: project.tags,
    }));

  return (
    <section className="orbit-landing" aria-labelledby="orbit-title">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <StarField count={140} seed={11} />
      <ShootingStars />
      <div className="orbit-intro container">
        <p className="eyebrow">Stellar ecosystem directory</p>
        <h1 id="orbit-title">Projects in orbit</h1>
        <p className="orbit-hint orbit-hint-pointer">
          Hover a project for a quick look. Select the black hole to enter the directory.
        </p>
        <p className="orbit-hint orbit-hint-touch">
          Tap a project for a quick look. Tap the black hole to enter the directory.
        </p>
      </div>
      <OrbitHero projects={orbiting} centerHref="/discover" />
    </section>
  );
}
