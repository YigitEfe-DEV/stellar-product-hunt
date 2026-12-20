import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectShowcase } from "@/components/projects/ProjectShowcase";
import { Icon } from "@/components/ui/Icon";
import { locales, localeAlternates, localizePath, ogLocales } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { categoryLabel } from "@/lib/projects/catalog";
import { categoryHref, relatedProjects } from "@/lib/projects/discovery";
import { projects } from "@/lib/projects/repository";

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
    alternates: localeAlternates(lang, path),
    // Seed listings are short (thin content); index a project page once its
    // team submits the full listing.
    robots: project.source === "seed" ? { index: false, follow: true } : undefined,
    openGraph: {
      title: project.name,
      description: project.shortDescription,
      type: "website",
      url: localizePath(lang, path),
      locale: ogLocales[lang],
      alternateLocale: locales.filter((other) => other !== lang).map((other) => ogLocales[other]),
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

async function ProjectContent({ params }: { params: PageProps<"/[lang]/projects/[slug]">["params"] }) {
  const { slug } = await params;
  const i18n = await getI18n();
  const { lang, dict } = i18n;
  const project = await projects.getProjectBySlug(slug);
  if (!project) notFound();
  const related = relatedProjects(await projects.listProjects(), project);

  return (
    <>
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
      <ProjectShowcase project={project} related={related} i18n={i18n} />
    </>
  );
}

// Listed slugs are prerendered in full (the boundary resolves at build time).
// Unknown slugs render on request; the boundary keeps notFound() inside the
// [lang] layout, which has no root layout above it to fall back to.
export default function ProjectPage({ params }: PageProps<"/[lang]/projects/[slug]">) {
  return (
    <article className="project-page showcase-page container">
      <Suspense fallback={<div className="showcase-placeholder" aria-busy="true" />}>
        <ProjectContent params={params} />
      </Suspense>
    </article>
  );
}
