import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UpvoteButton } from "@/components/projects/UpvoteButton";
import { Icon } from "@/components/ui/Icon";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { categoryLabel, statusLabel } from "@/lib/projects/catalog";
import { projects } from "@/lib/projects/repository";

export async function generateStaticParams() {
  return (await projects.listSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await projects.getProjectBySlug(slug);
  if (!project) return {};

  return {
    title: project.name,
    description: project.shortDescription,
    alternates: { canonical: `/projects/${project.slug}` },
    // Seed listings are short; index project pages once teams submit full listings.
    robots: { index: false, follow: true },
    openGraph: { title: project.name, description: project.shortDescription, type: "website" },
  };
}

function hostname(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = await projects.getProjectBySlug(slug);
  if (!project) notFound();

  return (
    <article className="project-page container">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link href="/#discover">
          <Icon name="arrowLeft" size={14} /> All projects
        </Link>
      </nav>

      <header className="project-header">
        <ProjectMark name={project.name} size="lg" />
        <div className="project-header-text">
          <p className="eyebrow">{categoryLabel(project.category)}</p>
          <h1>{project.name}</h1>
          <p className="lede">{project.shortDescription}</p>
          <div className="project-meta">
            <StatusBadge status={project.status} />
            {project.tags.map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="project-header-actions">
          {project.links.website ? (
            <a className="button" href={project.links.website} target="_blank" rel="noopener noreferrer">
              Visit website <Icon name="external" />
            </a>
          ) : null}
          <UpvoteButton slug={project.slug} name={project.name} size="lg" />
        </div>
      </header>

      <div className="project-body">
        <section className="project-section" aria-labelledby="about-title">
          <h2 id="about-title">About this listing</h2>
          <p className="notice">
            <b>Seed listing.</b> We added this project from public information. The full
            write-up, screenshots and builder profiles appear once the team claims or submits
            the listing.
          </p>
        </section>

        <aside className="project-details" aria-labelledby="details-title">
          <h2 id="details-title">Details</h2>
          <dl>
            <div>
              <dt>Category</dt>
              <dd>{categoryLabel(project.category)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{statusLabel(project.status)}</dd>
            </div>
            <div>
              <dt>Website</dt>
              <dd>
                {project.links.website ? (
                  <a href={project.links.website} target="_blank" rel="noopener noreferrer">
                    {hostname(project.links.website)}
                  </a>
                ) : (
                  "Not provided"
                )}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </article>
  );
}
