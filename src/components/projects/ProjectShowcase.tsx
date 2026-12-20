import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { categoryLabel, getTechnology, statusLabel } from "@/lib/projects/catalog";
import type { Project, ProjectLinks } from "@/lib/projects/types";
import { UpvoteButton } from "./UpvoteButton";

// Full project page body: identity, cover, story, technologies, links and
// team. Used by /projects/[slug] and by the submission preview, so it stays
// a plain synchronous component: no data fetching and no server-only
// imports. With `preview` the listing is not published yet, so upvoting is
// replaced by a note and headings start one level lower (the preview sits
// under the submit page's own h1).

type ProjectShowcaseProps = {
  project: Project;
  preview?: boolean;
};

const linkLabels: { key: keyof ProjectLinks; label: string; icon: IconName }[] = [
  { key: "website", label: "Website", icon: "external" },
  { key: "github", label: "GitHub", icon: "github" },
  { key: "demo", label: "Demo", icon: "external" },
];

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

export function ProjectShowcase({ project, preview = false }: ProjectShowcaseProps) {
  const Title = preview ? "h2" : "h1";
  const Heading = preview ? "h3" : "h2";
  const idPrefix = `showcase-${project.slug || "preview"}`;
  const isSeed = project.source === "seed";
  const about = paragraphs(project.description);
  const technologies = project.stellarTechnologies
    .map((id) => getTechnology(id))
    .filter((technology) => technology !== undefined);
  const links = linkLabels.flatMap(({ key, label, icon }) => {
    const href = project.links[key]?.trim();
    return href ? [{ key, label, icon, href }] : [];
  });

  return (
    <div className="showcase">
      <header className="showcase-header">
        <ProjectMark name={project.name} logo={project.logo} size="lg" />
        <div className="showcase-identity">
          <Title className="showcase-title">{project.name || "Untitled project"}</Title>
          {project.shortDescription ? (
            <p className="showcase-summary">{project.shortDescription}</p>
          ) : null}
          <p className="showcase-facts">
            <StatusBadge status={project.status} />
            <span>{categoryLabel(project.category)}</span>
          </p>
        </div>
        <div className="showcase-actions">
          {project.links.website ? (
            <a className="button" href={project.links.website} target="_blank" rel="noopener noreferrer">
              Visit website <Icon name="external" />
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          ) : null}
          {preview ? (
            <p className="showcase-upvote-note">Upvotes open after publishing</p>
          ) : (
            <UpvoteButton slug={project.slug} name={project.name} size="lg" />
          )}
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
            <figcaption>Image: {project.cover.credit}</figcaption>
          ) : null}
        </figure>
      ) : null}

      <div className="showcase-body">
        <div className="showcase-main">
          <section className="showcase-section" aria-labelledby={`${idPrefix}-about`}>
            <Heading className="showcase-heading" id={`${idPrefix}-about`}>About</Heading>
            {about.length > 0 ? (
              <div className="showcase-prose">
                {about.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            ) : isSeed ? (
              <p className="notice">
                <b>Seed listing.</b> We added this project from public information: its name,
                one-line description, category and official website. The full story, team and
                screenshots appear once the team submits the listing.
              </p>
            ) : (
              <p className="showcase-empty">No description yet.</p>
            )}
          </section>

          <section className="showcase-section" aria-labelledby={`${idPrefix}-built-with`}>
            <Heading className="showcase-heading" id={`${idPrefix}-built-with`}>Built with</Heading>
            {technologies.length > 0 ? (
              <ul className="showcase-tech" aria-label="Stellar technologies">
                {technologies.map((technology) => (
                  <li key={technology.id}>
                    <span className="showcase-tech-name">{technology.label}</span>
                    <span className="showcase-tech-description">{technology.description}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="showcase-empty">No Stellar technologies listed yet.</p>
            )}
            {project.tags.length > 0 ? (
              <ul className="showcase-tags" aria-label="Tags">
                {project.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>

        <aside className="showcase-aside" aria-label="Project details">
          <section className="showcase-aside-section" aria-labelledby={`${idPrefix}-links`}>
            <Heading className="showcase-heading" id={`${idPrefix}-links`}>Links</Heading>
            {links.length > 0 ? (
              <ul className="showcase-links">
                {links.map((link) => (
                  <li key={link.key}>
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      <span className="showcase-link-label">{link.label}</span>
                      <span className="showcase-link-url">{displayUrl(link.href)}</span>
                      <Icon name={link.icon} />
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="showcase-empty">No links provided.</p>
            )}
          </section>

          <section className="showcase-aside-section" aria-labelledby={`${idPrefix}-team`}>
            <Heading className="showcase-heading" id={`${idPrefix}-team`}>Team</Heading>
            {project.team.length > 0 ? (
              <ul className="showcase-team">
                {project.team.map((member, index) => (
                  <li key={`${member.name}-${index}`}>
                    <span className="showcase-member">
                      {member.username ? (
                        <Link href={`/u/${member.username}`}>{member.name}</Link>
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
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="showcase-empty">
                Team not listed yet.
                {isSeed ? " Seed listings name the team once the project submits its own listing." : null}
              </p>
            )}
          </section>

          <section className="showcase-aside-section" aria-labelledby={`${idPrefix}-details`}>
            <Heading className="showcase-heading" id={`${idPrefix}-details`}>Details</Heading>
            <dl className="showcase-details">
              <div>
                <dt>Status</dt>
                <dd>{statusLabel(project.status)}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{categoryLabel(project.category)}</dd>
              </div>
              <div>
                <dt>Listing</dt>
                <dd>{isSeed ? "Seed listing" : preview ? "Preview, not published" : "Submitted by the team"}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
