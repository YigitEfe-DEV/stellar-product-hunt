"use client";

import { useI18n } from "@/i18n/client";
import type { Project } from "@/lib/projects/types";
import { ProjectCard } from "./ProjectCard";

type ProjectListProps = {
  projects: Project[];
  // Leaderboard positions by slug; projects without upvotes are absent.
  ranks?: ReadonlyMap<string, number>;
  onClearFilters?: () => void;
};

export function ProjectList({ projects, ranks, onClearFilters }: ProjectListProps) {
  const { dict } = useI18n();
  if (projects.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-title">{dict.discover.emptyTitle}</p>
        <p>{dict.discover.emptyBody}</p>
        {onClearFilters ? (
          <button type="button" className="button-secondary" onClick={onClearFilters}>
            {dict.discover.clearFilters}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <ol className="project-list project-leaderboard" id="projects">
      {projects.map((project) => (
        <ProjectCard
          key={project.slug}
          project={project}
          rank={ranks ? (ranks.get(project.slug) ?? null) : undefined}
        />
      ))}
    </ol>
  );
}
