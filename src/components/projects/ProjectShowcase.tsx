import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { localizePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import {
  categoryLabel,
  getTechnology,
  statusDescription,
  statusLabel,
} from "@/lib/projects/catalog";
import { categoryHref } from "@/lib/projects/discovery";
import type { Project, ProjectLinks } from "@/lib/projects/types";
import { ProjectCard } from "./ProjectCard";
import { UpvoteButton } from "./UpvoteButton";

// Full project page body: identity and primary action, cover, key facts,
// links, story, technologies, team and related projects. Used by
// /projects/[slug] and by the submission preview, so it stays a plain
// synchronous component: no data fetching and no server-only imports. With
// `preview` the listing is not published yet, so upvoting is replaced by a
// note, empty sections show a hint for the submitter, and headings start
// two levels lower (the title sits under the submit page's "Preview" h2).
// Copy comes in through `i18n` (dict.showcase): the project page passes the
// server dictionary, the submission preview the one from useI18n().

type LinkKey = keyof ProjectLinks;
type ShowcaseCopy = Dictionary["showcase"];

function linkMeta(copy: ShowcaseCopy): Record<LinkKey, { label: string; icon: IconName }> {
  return {
    demo: { label: copy.linkDemo, icon: "external" },
    website: { label: copy.linkWebsite, icon: "external" },
    github: { label: copy.linkGithub, icon: "github" },
  };
}

// Links grouped by what the visitor wants to do. Community and Docs have no
// fields in ProjectLinks yet, so they stay empty and are never rendered;
// add keys here once the data model has them.
function linkGroups(copy: ShowcaseCopy): { id: string; label: string; keys: LinkKey[] }[] {
  return [
    { id: "try", label: copy.groupTry, keys: ["demo", "website"] },
    { id: "source", label: copy.groupSource, keys: ["github"] },
    { id: "community", label: copy.groupCommunity, keys: [] },
    { id: "docs", label: copy.groupDocs, keys: [] },
  ];
}

type ProjectShowcaseProps = {
  project: Project;
  // Same-category projects for "More in {category}". The preview passes [].
  related: Project[];
  preview?: boolean;
  discussion?: ReactNode;
  i18n: { lang: Locale; dict: Dictionary };
};

// Shows "example.com/path" for a link; falls back to the raw text when a
// preview contains a value that is not a valid URL yet.
function displayUrl(url: string) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/$/, "");
    return parsed.hostname.replace(/^www\./, "") + path;
  } catch {
    return url;
  }
}

function paragraphs(text: string | undefined) {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function NewTabNote({ text }: { text: string }) {
  return <span className="visually-hidden">{text}</span>;
}

export function ProjectShowcase({
  project,
  related,
  preview = false,
  discussion,
  i18n,
}: ProjectShowcaseProps) {
  const { lang, dict } = i18n;
  const copy = dict.showcase;
  const newTab = dict.common.newTab;
  // In the preview the submit page's "Preview" h2 sits above the title.
  const Title = preview ? "h3" : "h1";
  const Heading = preview ? "h4" : "h2";
  const Subheading = preview ? "h5" : "h3";
  const idPrefix = `showcase-${project.slug || "preview"}`;
  const isSeed = project.source === "seed";
  const category = categoryLabel(dict, project.category);
  const about = paragraphs(project.description);
  const technologies = project.stellarTechnologies
    .map((id) => getTechnology(dict, id))
    .filter((technology) => technology !== undefined);

  const href = (key: LinkKey) => project.links[key]?.trim() || undefined;
  const meta = linkMeta(copy);
  const groups = linkGroups(copy).flatMap((group) => {
    const links = group.keys.flatMap((key) => {
      const url = href(key);
      return url ? [{ key, url, ...meta[key] }] : [];
    });
    return links.length > 0 ? [{ ...group, links }] : [];
  });

  // Primary action: the demo when there is one, else the website.
  const demo = href("demo");
  const website = href("website");
  const github = href("github");
  const primary = demo
    ? { url: demo, label: copy.tryDemo }
    : website
      ? { url: website, label: copy.visitWebsite }
      : null;

  const listing = isSeed
    ? copy.listingSeed
    : preview
      ? copy.listingPreview
      : copy.listingSubmitted;
  const showAbout = about.length > 0 || isSeed || preview;
  const showBuiltWith = technologies.length > 0 || project.tags.length > 0 || preview;

  return (
    <div className="showcase">
      <header className="showcase-header">
        <ProjectMark name={project.name} logo={project.logo} size="lg" />
        <div className="showcase-identity">
          <Title className="showcase-title">{project.name || copy.untitled}</Title>
          {project.shortDescription ? (
            <p className="showcase-summary">{project.shortDescription}</p>
          ) : null}
          <p className="showcase-meta">
            {project.isFeatured ? (
              <span className="featured-badge">{dict.discover.featuredBadge}</span>
            ) : null}
            <StatusBadge status={project.status} />
            <span>{category}</span>
            {technologies.map((technology) => (
              <span key={technology.id} className="showcase-meta-tech">
                {technology.label}
              </span>
            ))}
          </p>
        </div>
        <div className="showcase-actions">
          {primary ? (
            <a
              className="button showcase-primary"
              href={primary.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {primary.label} <Icon name="external" />
              <NewTabNote text={newTab} />
            </a>
          ) : null}
          {preview ? (
            <p className="showcase-upvote-note">{copy.upvoteNote}</p>
          ) : (
            <UpvoteButton
              projectId={project.id}
              slug={project.slug}
              name={project.name}
              initialCount={project.voteCount}
              size="lg"
              label={copy.upvote}
            />
          )}
          {github ? (
            <a className="button-secondary" href={github} target="_blank" rel="noopener noreferrer">
              <Icon name="github" /> {copy.viewSource}
              <NewTabNote text={newTab} />
            </a>
          ) : null}
        </div>
      </header>

      {project.cover?.src ? (
        <figure className="showcase-cover">
          <div className="showcase-cover-frame">
            {/* unoptimized: covers can be /public files, https URLs from any
                host or blob: URLs from a local preview. Seed covers are
                already resized to at most 1600 px wide. */}
            <Image
              src={project.cover.src}
              alt={project.cover.alt}
              fill
              sizes="(max-width: 1240px) 100vw, 1180px"
              unoptimized
              loading={preview ? "lazy" : "eager"}
            />
          </div>
          {project.cover.credit ? (
            <figcaption>{format(copy.imageCredit, {
                credit: copy.imageCredits[project.cover.credit] ?? project.cover.credit,
              })}</figcaption>
          ) : null}
        </figure>
      ) : null}

      {/* DOM order is the mobile reading order: facts and links, story,
          team. On wide screens the grid puts facts, links and team in the
          right rail next to the story. */}
      <div className="showcase-body">
        <aside className="showcase-rail showcase-rail-facts" aria-label={copy.detailsLabel}>
          <section className="showcase-aside-section" aria-labelledby={`${idPrefix}-facts`}>
            <Heading className="showcase-rail-heading" id={`${idPrefix}-facts`}>
              {copy.keyFacts}
            </Heading>
            <dl className="showcase-details">
              <div>
                <dt>{copy.status}</dt>
                <dd>
                  <span className="showcase-detail-value">{statusLabel(dict, project.status)}</span>
                  <span className="showcase-detail-note">{statusDescription(dict, project.status)}</span>
                </dd>
              </div>
              <div>
                <dt>{copy.category}</dt>
                <dd>
                  <Link className="showcase-detail-link" href={categoryHref(lang, project.category)}>
                    {category}
                  </Link>
                </dd>
              </div>
              <div>
                <dt>{copy.listing}</dt>
                <dd>{listing}</dd>
              </div>
              {isSeed && project.team.length === 0 ? (
                <div>
                  <dt>{copy.team}</dt>
                  <dd className="showcase-detail-note">{copy.teamSeed}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          {groups.length > 0 ? (
            <section className="showcase-aside-section" aria-labelledby={`${idPrefix}-links`}>
              <Heading className="showcase-rail-heading" id={`${idPrefix}-links`}>
                {copy.links}
              </Heading>
              {groups.map((group) => (
                <div key={group.id} className="showcase-link-group">
                  <Subheading className="showcase-link-group-label" id={`${idPrefix}-links-${group.id}`}>
                    {group.label}
                  </Subheading>
                  <ul className="showcase-links" aria-labelledby={`${idPrefix}-links-${group.id}`}>
                    {group.links.map((link) => (
                      <li key={link.key}>
                        <a href={link.url} target="_blank" rel="noopener noreferrer">
                          <span className="showcase-link-label">{link.label}</span>
                          <span className="showcase-link-url">{displayUrl(link.url)}</span>
                          <Icon name={link.icon} />
                          <NewTabNote text={newTab} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ) : null}
        </aside>

        {showAbout || showBuiltWith ? (
          <div className="showcase-main">
            {showAbout ? (
              <section className="showcase-section" aria-labelledby={`${idPrefix}-about`}>
                <Heading className="showcase-heading" id={`${idPrefix}-about`}>
                  {copy.about}
                </Heading>
                {about.length > 0 ? (
                  <div className="showcase-prose">
                    {about.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                ) : isSeed ? (
                  <p className="notice">
                    <b>{copy.seedTitle}</b> {copy.seedBody}
                  </p>
                ) : (
                  <p className="showcase-empty">{copy.noDescription}</p>
                )}
              </section>
            ) : null}

            {showBuiltWith ? (
              <section className="showcase-section" aria-labelledby={`${idPrefix}-built-with`}>
                <Heading className="showcase-heading" id={`${idPrefix}-built-with`}>
                  {copy.builtWith}
                </Heading>
                {technologies.length > 0 ? (
                  <ul className="showcase-tech" aria-label={copy.technologiesLabel}>
                    {technologies.map((technology) => (
                      <li key={technology.id}>
                        <span className="showcase-tech-name">{technology.label}</span>
                        <span className="showcase-tech-description">{technology.description}</span>
                      </li>
                    ))}
                  </ul>
                ) : preview ? (
                  <p className="showcase-empty">{copy.noTechnologies}</p>
                ) : null}
                {project.tags.length > 0 ? (
                  <ul className="showcase-tags" aria-label={copy.tagsLabel}>
                    {project.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}
          </div>
        ) : null}

        {project.team.length > 0 ? (
          <section
            className="showcase-rail showcase-rail-team showcase-aside-section"
            aria-labelledby={`${idPrefix}-team`}
          >
            <Heading className="showcase-rail-heading" id={`${idPrefix}-team`}>
              {copy.team}
            </Heading>
            <ul className="showcase-team">
              {project.team.map((member, index) => (
                <li key={`${member.name}-${index}`}>
                  <span className="showcase-member">
                    {member.username ? (
                      <Link href={localizePath(lang, `/u/${member.username}`)}>{member.name}</Link>
                    ) : (
                      <span>{member.name}</span>
                    )}
                    {member.role ? <span className="showcase-member-role">{member.role}</span> : null}
                  </span>
                  {member.url ? (
                    <a
                      className="showcase-member-url"
                      href={member.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {displayUrl(member.url)} <Icon name="external" size={14} />
                      <NewTabNote text={newTab} />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {discussion}

      {related.length > 0 ? (
        <section className="showcase-related" aria-labelledby={`${idPrefix}-related`}>
          <div className="showcase-related-head">
            <Heading className="showcase-heading" id={`${idPrefix}-related`}>
              {format(copy.moreIn, { category })}
            </Heading>
            <Link className="showcase-related-all" href={categoryHref(lang, project.category)}>
              {format(copy.seeAll, { category })} <Icon name="arrowRight" size={14} />
            </Link>
          </div>
          <ul className="project-list">
            {related.map((other) => (
              <ProjectCard key={other.slug} project={other} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
