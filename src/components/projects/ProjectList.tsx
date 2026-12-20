"use client";

import { useI18n } from "@/i18n/client";
import type { Project } from "@/lib/projects/types";
import { ProjectCard } from "./ProjectCard";

type ProjectListProps = {
  projects: Project[];
  onClearFilters?: () => void;
};

export function ProjectList({ projects, onClearFilters }: ProjectListProps) {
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
    <ol className="project-list" id="projects">
      {projects.map((project) => (
        <ProjectCard key={project.slug} project={project} />
      ))}
    </ol>
  );
}
