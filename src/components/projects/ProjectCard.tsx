import Link from "next/link";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { categoryLabel } from "@/lib/projects/catalog";
import type { Project } from "@/lib/projects/types";
import { UpvoteButton } from "./UpvoteButton";

// One directory row. The name links to the detail page and the link covers
// the row; the upvote button sits above that link so both stay usable.
export function ProjectCard({ project }: { project: Project }) {
  return (
    <li className="project-row">
      <ProjectMark name={project.name} />
      <div className="project-row-body">
        <h3 className="project-row-title">
          <Link href={`/projects/${project.slug}`} className="row-link">
            {project.name}
          </Link>
        </h3>
        <p className="project-row-description">{project.shortDescription}</p>
        <div className="project-meta">
          <span>{categoryLabel(project.category)}</span>
          <StatusBadge status={project.status} />
          {project.tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </div>
      </div>
      <UpvoteButton slug={project.slug} name={project.name} />
    </li>
  );
}
