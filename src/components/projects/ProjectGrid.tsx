import type { Project, SortOption } from "@/lib/types";
import { ProjectCard } from "./ProjectCard";

type ProjectGridProps = {
  projects: Project[];
  sort: SortOption;
  votedIds: number[];
  onVote: (id: number) => void;
};

export function ProjectGrid({ projects, sort, votedIds, onVote }: ProjectGridProps) {
  return (
    <div className="project-grid" id="projects">
      {projects.length > 0 ? (
        projects.map((project, index) => (
          <ProjectCard
            key={project.id}
            project={project}
            highlight={index === 0 && sort === "Trending" ? "#1 this week" : "Stellar ecosystem"}
            voted={votedIds.includes(project.id)}
            onVote={onVote}
          />
        ))
      ) : (
        <div className="empty-state">
          No projects match that search yet. Try another name or category.
        </div>
      )}
    </div>
  );
}
