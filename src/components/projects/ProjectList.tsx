import type { Project } from "@/lib/projects/types";
import { ProjectCard } from "./ProjectCard";

type ProjectListProps = {
  projects: Project[];
  onClearFilters?: () => void;
};

export function ProjectList({ projects, onClearFilters }: ProjectListProps) {
  if (projects.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-title">No projects match these filters.</p>
        <p>Try a different name or category, or clear the filters to see every listing.</p>
        {onClearFilters ? (
          <button type="button" className="button-secondary" onClick={onClearFilters}>
            Clear filters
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
