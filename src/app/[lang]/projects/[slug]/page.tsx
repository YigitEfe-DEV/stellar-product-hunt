import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectCommentsSection } from "@/components/comments/ProjectCommentsSection";
import { ProjectShowcase } from "@/components/projects/ProjectShowcase";
import { Icon } from "@/components/ui/Icon";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/user";
import { categoryLabel } from "@/lib/projects/catalog";
import { categoryHref, relatedProjects } from "@/lib/projects/discovery";
import { projects } from "@/lib/projects/repository";
import { socialMetadata } from "@/lib/metadata/social";
import { ProjectSkeleton } from "./loading";

// Cache Components needs at least one param to validate the route at build
// time. With an empty catalogue, the placeholder resolves to notFound().
const PLACEHOLDER_SLUG = "__placeholder__";

// Runs once per locale from the [lang] layout; slugs are the same in both.
export async function generateStaticParams() {
  const slugs = await projects.listSlugs();
  if (slugs.length === 0) return [{ slug: PLACEHOLDER_SLUG }];
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { lang } = await getI18n();
  const project = await projects.getProjectBySlug(slug);
  if (!project) return {};

  const path = `/projects/${project.slug}`;
  return {
    title: project.name,
    description: project.shortDescription,
    alternates: localeAlternates(lang, path),
    // Seed listings are short (thin content); index a project page once its
    // team submits the full listing.
    ...(project.source === "seed" ? { robots: { index: false, follow: true } } : {}),
    ...socialMetadata(lang, {
      title: project.name,
      description: project.shortDescription,
      path,
      // The project's own cover makes a better share card than the site image.
      images: project.cover
        ? [
            {
              url: project.cover.src,
              width: project.cover.width,
              height: project.cover.height,
              alt: project.cover.alt,
            },
          ]
        : undefined,
    }),
  };
}

async function OwnerProjectActions({ ownerId, slug }: { ownerId: string; slug: string }) {
  const { lang, dict } = await getI18n();
  const user = await getCurrentUser();
  if (user?.id !== ownerId) return null;
  return (
    <Link href={localizePath(lang, `/projects/${slug}/edit`)} className="button-secondary">
      {dict.project.editProject}
    </Link>
  );
}

async function ProjectContent({ params }: { params: PageProps<"/[lang]/projects/[slug]">["params"] }) {
  const { slug } = await params;
  const i18n = await getI18n();
  const { lang, dict } = i18n;
  const project = await projects.getProjectBySlug(slug);
  if (!project) notFound();
  const related = relatedProjects(await projects.listProjects(), project);

  return (
    <>
      <div className="breadcrumb-bar">
        <nav aria-label={dict.project.breadcrumb} className="breadcrumb">
          <ol className="breadcrumb-list">
            <li>
              <Link href={localizePath(lang, "/discover")}>
                <Icon name="arrowLeft" size={14} /> {dict.project.allProjects}
              </Link>
            </li>
            <li>
              <Link href={categoryHref(lang, project.category)}>
                {categoryLabel(dict, project.category)}
              </Link>
            </li>
            <li aria-current="page">{project.name}</li>
          </ol>
        </nav>
        {project.source === "submitted" && project.ownerId ? (
          <Suspense fallback={null}>
            <OwnerProjectActions ownerId={project.ownerId} slug={project.slug} />
          </Suspense>
        ) : null}
      </div>
      <ProjectShowcase
        project={project}
        related={related}
        i18n={i18n}
        discussion={
          <ProjectCommentsSection
            projectId={project.id}
            projectSlug={project.slug}
            projectOwnerId={project.ownerId}
            dict={dict}
          />
        }
      />
    </>
  );
}

// Listed slugs are prerendered in full (the boundary resolves at build time).
// Unknown slugs render on request; the boundary keeps notFound() inside the
// [lang] layout, which has no root layout above it to fall back to.
export default async function ProjectPage({ params }: PageProps<"/[lang]/projects/[slug]">) {
  const { dict } = await getI18n();
  return (
    <article className="project-page showcase-page container">
      <Suspense fallback={<ProjectSkeleton label={dict.common.loading} />}>
        <ProjectContent params={params} />
      </Suspense>
    </article>
  );
}
