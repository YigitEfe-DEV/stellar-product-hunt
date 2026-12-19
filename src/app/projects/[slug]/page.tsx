import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UpvoteButton } from "@/components/projects/UpvoteButton";
import { Icon } from "@/components/ui/Icon";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getProjectBySlug, seedProjects } from "@/lib/sample-projects";

export function generateStaticParams() {
  return seedProjects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return {};

  return {
    title: project.name,
    description: project.description,
    alternates: { canonical: `/projects/${project.slug}` },
    // Seed listings are short; index project pages once teams submit full listings.
    robots: { index: false, follow: true },
    openGraph: { title: project.name, description: project.description, type: "website" },
  };
}

function hostname(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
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
          <p className="eyebrow">{project.category}</p>
          <h1>{project.name}</h1>
          <p className="lede">{project.description}</p>
          <div className="project-meta">
            {project.stage ? <StatusBadge stage={project.stage} /> : null}
            {project.tags.map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="project-header-actions">
          {project.website ? (
            <a className="button" href={project.website} target="_blank" rel="noopener noreferrer">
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
              <dd>{project.category}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{project.stage ?? "Not provided"}</dd>
            </div>
            <div>
              <dt>Website</dt>
              <dd>
                {project.website ? (
                  <a href={project.website} target="_blank" rel="noopener noreferrer">
                    {hostname(project.website)}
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
