"use client";

import Link from "next/link";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { categoryLabel } from "@/lib/projects/catalog";
import type { Project } from "@/lib/projects/types";
import { UpvoteButton } from "./UpvoteButton";

export function FeaturedProjects({ projects }: { projects: Project[] }) {
  const { lang, dict } = useI18n();
  if (projects.length === 0) return null;

  return (
    <section className="featured-shelf container" aria-labelledby="featured-heading">
      <div className="featured-header">
        <h2 id="featured-heading" className="featured-heading">
          {dict.discover.featuredHeading}
        </h2>
      </div>
      <ul className="featured-grid">
        {projects.slice(0, 3).map((project) => (
          <li key={project.slug} className="featured-card">
            <div className="featured-card-top">
              <ProjectMark name={project.name} logo={project.logo} />
              <UpvoteButton
                projectId={project.id}
                slug={project.slug}
                name={project.name}
                initialCount={project.voteCount}
              />
            </div>
            <h3 className="featured-card-title">
              <Link href={localizePath(lang, `/projects/${project.slug}`)} className="row-link">
                {project.name}
              </Link>
            </h3>
            <p className="featured-card-description">{project.shortDescription}</p>
            <div className="project-meta">
              <span className="featured-badge">{dict.discover.featuredBadge}</span>
              <StatusBadge status={project.status} />
              <span>{categoryLabel(dict, project.category)}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
