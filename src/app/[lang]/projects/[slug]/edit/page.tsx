import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { SubmissionForm } from "@/components/submit/SubmissionForm";
import { Icon } from "@/components/ui/Icon";
import { localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/user";
import { projects } from "@/lib/projects/repository";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/projects/[slug]/edit">): Promise<Metadata> {
  const { slug } = await params;
  const { dict } = await getI18n();
  const project = await projects.getProjectBySlug(slug);
  if (!project || project.source !== "submitted") {
    return { title: dict.project.editProject, robots: { index: false, follow: false } };
  }
  return {
    title: format(dict.project.editMetaTitle, { name: project.name }),
    robots: { index: false, follow: false },
  };
}

async function EditProjectContent({
  params,
}: {
  params: PageProps<"/[lang]/projects/[slug]/edit">["params"];
}) {
  const { slug } = await params;
  const { lang, dict } = await getI18n();

  if (!isSupabaseConfigured()) notFound();

  const user = await getCurrentUser();
  if (!user) {
    redirect(
      `${localizePath(lang, "/login")}?next=${encodeURIComponent(localizePath(lang, `/projects/${slug}/edit`))}`,
    );
  }

  const [project, slugs] = await Promise.all([
    projects.getProjectBySlug(slug),
    projects.listSlugs(),
  ]);

  if (!project || project.source !== "submitted" || !project.id || project.ownerId !== user.id) {
    notFound();
  }

  return (
    <>
      <nav aria-label={dict.project.breadcrumb} className="breadcrumb">
        <ol className="breadcrumb-list">
          <li>
            <Link href={localizePath(lang, `/projects/${project.slug}`)}>
              <Icon name="arrowLeft" size={14} /> {dict.project.backToProject}
            </Link>
          </li>
          <li aria-current="page">{dict.project.editProject}</li>
        </ol>
      </nav>
      <header className="submit-intro">
        <p className="eyebrow">{dict.project.editProject}</p>
        <h1 id="edit-project-title">{format(dict.project.editTitle, { name: project.name })}</h1>
        <p className="lede">{dict.project.editLede}</p>
      </header>
      <SubmissionForm
        existingSlugs={slugs}
        canPublish
        mode="edit"
        initialProject={project}
      />
    </>
  );
}

export default async function EditProjectPage({
  params,
}: PageProps<"/[lang]/projects/[slug]/edit">) {
  const { dict } = await getI18n();
  return (
    <section className="submit-page container" aria-labelledby="edit-project-title">
      <Suspense
        fallback={
          <div className="showcase-placeholder" role="status" aria-busy="true">
            <span className="visually-hidden">{dict.common.loading}</span>
          </div>
        }
      >
        <EditProjectContent params={params} />
      </Suspense>
    </section>
  );
}
