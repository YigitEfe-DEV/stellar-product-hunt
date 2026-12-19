import type { Project } from "@/lib/types";

type ProjectCardProps = {
  project: Project;
  highlight: string;
  voted: boolean;
  onVote: (id: number) => void;
};

export function ProjectCard({ project, highlight, voted, onVote }: ProjectCardProps) {
  return (
    <article className="project-card">
      <div className="card-top">
        <div className={`project-icon ${project.accent}`}>{project.symbol}</div>
        <button
          onClick={() => onVote(project.id)}
          className={voted ? "vote-button voted" : "vote-button"}
          aria-label={`Upvote ${project.name}`}
          aria-pressed={voted}
        >
          <span>↑</span>
          {project.votes}
        </button>
      </div>
      <div className="project-category">
        {project.category} <span>·</span> {highlight}
      </div>
      <h3>{project.name}</h3>
      <p className="project-description">{project.description}</p>
      <div className="card-footer">
        <div className="tag-list">
          {project.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <button className="arrow-button" aria-label={`View ${project.name}`}>
          ↗
        </button>
      </div>
    </article>
  );
}
