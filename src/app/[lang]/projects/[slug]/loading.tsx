export function ProjectSkeleton() {
  return (
    <div className="skeleton-stack" role="status" aria-busy="true">
      <div className="skeleton skeleton-crumb" aria-hidden="true" />
      <div className="skeleton skeleton-hero" aria-hidden="true" />
      <div className="skeleton skeleton-cover" aria-hidden="true" />
      <div className="skeleton skeleton-row" aria-hidden="true" />
    </div>
  );
}

export default function ProjectLoading() {
  return (
    <article className="project-page showcase-page container">
      <ProjectSkeleton />
    </article>
  );
}
