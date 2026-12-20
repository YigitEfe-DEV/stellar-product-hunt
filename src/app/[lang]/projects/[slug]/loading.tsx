import { getI18n } from "@/i18n/server";

export function ProjectSkeleton({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="skeleton-stack" role="status" aria-busy="true">
      <span className="visually-hidden">{label}</span>
      <div className="skeleton skeleton-crumb" aria-hidden="true" />
      <div className="skeleton skeleton-hero" aria-hidden="true" />
      <div className="skeleton skeleton-cover" aria-hidden="true" />
      <div className="skeleton skeleton-row" aria-hidden="true" />
    </div>
  );
}

export default async function ProjectLoading() {
  const { dict } = await getI18n();
  return (
    <article className="project-page showcase-page container">
      <ProjectSkeleton label={dict.common.loading} />
    </article>
  );
}
