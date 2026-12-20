"use client";

import Link from "next/link";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { medalForRank, StellarMedal } from "@/components/ui/StellarMedal";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { categoryLabel } from "@/lib/projects/catalog";
import type { Project } from "@/lib/projects/types";
import { UpvoteButton } from "./UpvoteButton";

// Rows stay one line of metadata: the full tag list is on the project page.
const MAX_ROW_TAGS = 3;

type ProjectCardProps = {
  project: Project;
  // Leaderboard position: a number, null when the project has no upvotes yet,
  // or undefined outside the leaderboard (no rank column).
  rank?: number | null;
};

// One directory row. The name links to the detail page and the link covers
// the row; the upvote button sits above that link so both stay usable. On the
// leaderboard the top three get the Stellar mark in gold, silver and bronze.
export function ProjectCard({ project, rank }: ProjectCardProps) {
  const { lang, dict } = useI18n();
  const tags = project.tags.slice(0, MAX_ROW_TAGS);
  const hiddenTags = project.tags.length - tags.length;
  const medal = medalForRank(rank ?? undefined);

  return (
    <li className={`project-row${medal ? ` project-row-${medal}` : ""}`}>
      {rank !== undefined ? (
        <span className="project-rank">
          {rank ? (
            <>
              <span className="visually-hidden">{format(dict.discover.rankLabel, { rank })}</span>
              {medal ? (
                <StellarMedal tier={medal} />
              ) : (
                <span className="project-rank-number" aria-hidden="true">
                  {rank}
                </span>
              )}
            </>
          ) : (
            <span className="project-rank-none" aria-hidden="true">
              –
            </span>
          )}
        </span>
      ) : null}
      <ProjectMark name={project.name} logo={project.logo} />
      <div className="project-row-body">
        <h3 className="project-row-title">
          <Link href={localizePath(lang, `/projects/${project.slug}`)} className="row-link">
            {project.name}
          </Link>
        </h3>
        <p className="project-row-description">{project.shortDescription}</p>
        <div className="project-meta">
          {project.isFeatured ? (
            <span className="featured-badge">{dict.discover.featuredBadge}</span>
          ) : null}
          <StatusBadge status={project.status} />
          <span>{categoryLabel(dict, project.category)}</span>
          {tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
          {hiddenTags > 0 ? (
            <span className="tag-more">{format(dict.discover.moreTags, { count: hiddenTags })}</span>
          ) : null}
        </div>
      </div>
      <UpvoteButton
        projectId={project.id}
        slug={project.slug}
        name={project.name}
        initialCount={project.voteCount}
      />
    </li>
  );
}
