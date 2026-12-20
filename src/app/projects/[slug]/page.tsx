import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectShowcase } from "@/components/projects/ProjectShowcase";
import { Icon } from "@/components/ui/Icon";
import { categoryLabel } from "@/lib/projects/catalog";
import { categoryHref, relatedProjects } from "@/lib/projects/discovery";
import { projects } from "@/lib/projects/repository";

// User-visible strings on this page (outside ProjectShowcase).
const copy = {
  breadcrumbLabel: "Breadcrumb",
  allProjects: "All projects",
};

// Cache Components needs at least one param to validate the route at build
// time. With an empty catalogue, the placeholder resolves to notFound().
const PLACEHOLDER_SLUG = "__placeholder__";

export async function generateStaticParams() {
  const slugs = await projects.listSlugs();
  if (slugs.length === 0) return [{ slug: PLACEHOLDER_SLUG }];
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await projects.getProjectBySlug(slug);
  if (!project) return {};

  const url = `/projects/${project.slug}`;
  const images = project.cover
    ? [
        {
          url: project.cover.src,
          width: project.cover.width,
          height: project.cover.height,
          alt: project.cover.alt,
        },
      ]
    : undefined;

  return {
    title: project.name,
    description: project.shortDescription,
    alternates: { canonical: url },
    // Seed listings are short (thin content); index a project page once its
    // team submits the full listing.
    robots: project.source === "seed" ? { index: false, follow: true } : undefined,
    openGraph: {
      title: project.name,
      description: project.shortDescription,
      type: "website",
      url,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: project.name,
      description: project.shortDescription,
      images,
    },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = await projects.getProjectBySlug(slug);
  if (!project) notFound();
  const related = relatedProjects(await projects.listProjects(), project);

  return (
    <article className="project-page showcase-page container">
      <nav aria-label={copy.breadcrumbLabel} className="breadcrumb">
        <ol className="breadcrumb-list">
          <li>
            <Link href="/discover">
              <Icon name="arrowLeft" size={14} /> {copy.allProjects}
            </Link>
          </li>
          <li>
            <Link href={categoryHref(project.category)}>{categoryLabel(project.category)}</Link>
          </li>
          <li aria-current="page">{project.name}</li>
        </ol>
      </nav>
      <ProjectShowcase project={project} related={related} />
    </article>
  );
}
