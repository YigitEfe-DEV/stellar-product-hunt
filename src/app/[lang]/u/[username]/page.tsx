import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AmbassadorBadge } from "@/components/ambassador/AmbassadorBadge";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { Icon } from "@/components/ui/Icon";
import { localeAlternates, localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/user";
import { getProfileByUsername } from "@/lib/profiles/queries";
import { projects } from "@/lib/projects/repository";
import { productName } from "@/lib/brand";
import { socialMetadata } from "@/lib/metadata/social";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  const { lang, dict } = await getI18n();
  const profile = await getProfileByUsername(username);
  if (!profile) return { title: dict.profile.notFoundTitle, robots: { index: false } };

  const name = profile.display_name ?? `@${profile.username}`;
  return {
    title: `${name} (@${profile.username})`,
    description:
      profile.bio ?? format(dict.profile.descriptionFallback, { name, product: productName }),
    alternates: localeAlternates(lang, `/u/${profile.username}`),
    // Profiles stay out of search results until members can choose to be
    // listed; links on them are still followed.
    robots: { index: false, follow: true },
    ...socialMetadata(lang, {
      title: `${name} (@${profile.username})`,
      description:
        profile.bio ?? format(dict.profile.descriptionFallback, { name, product: productName }),
      path: `/u/${profile.username}`,
    }),
  };
}

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

async function OwnerActions({ profileId }: { profileId: string }) {
  const { lang, dict } = await getI18n();
  const user = await getCurrentUser();
  if (user?.id !== profileId) return null;
  return (
    <Link href={localizePath(lang, "/settings/profile")} className="button-secondary">
      {dict.profile.editProfile}
    </Link>
  );
}

async function OwnerEmptyCta({ profileId }: { profileId: string }) {
  const { lang, dict } = await getI18n();
  const user = await getCurrentUser();
  if (user?.id !== profileId) return null;
  return (
    <Link href={localizePath(lang, "/submit")} className="button">
      {dict.profile.submitProject}
    </Link>
  );
}

async function ProfileContent({ params }: { params: PageProps<"/[lang]/u/[username]">["params"] }) {
  const { username } = await params;
  const { lang, dict } = await getI18n();
  const joinedFormat = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" });
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const builderProjects = await projects.listProjectsByOwner(profile.id);
  const name = profile.display_name ?? profile.username;
  const githubLogin = profile.github_url?.replace("https://github.com/", "");

  return (
    <>
      <header className="profile-header">
        <UserAvatar user={{ name, avatarUrl: profile.avatar_url }} size={96} lang={lang} />
        <div className="profile-heading">
          <h1>{name}</h1>
          <div className="profile-handle-row">
            <p className="profile-handle">@{profile.username}</p>
            {profile.is_ambassador ? (
              <AmbassadorBadge label={dict.ambassador.badgeLabel} size="sm" />
            ) : null}
          </div>
          {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}
          <ul className="profile-facts">
            {profile.website_url ? (
              <li>
                <a href={profile.website_url} target="_blank" rel="noopener noreferrer nofollow ugc">
                  <Icon name="external" size={14} /> {hostname(profile.website_url)}
                </a>
              </li>
            ) : null}
            {profile.github_url ? (
              <li>
                <a href={profile.github_url} target="_blank" rel="noopener noreferrer nofollow ugc">
                  <Icon name="github" size={14} /> {githubLogin}
                </a>
              </li>
            ) : null}
            <li>
              {format(dict.profile.joined, {
                date: joinedFormat.format(new Date(profile.created_at)),
              })}
            </li>
          </ul>
        </div>
        <Suspense fallback={null}>
          <OwnerActions profileId={profile.id} />
        </Suspense>
      </header>

      <section className="profile-section" aria-labelledby="profile-projects-title">
        <h2 id="profile-projects-title">{dict.profile.projects}</h2>
        {builderProjects.length > 0 ? (
          <ul className="project-list">
            {builderProjects.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <p className="empty-title">{dict.profile.emptyTitle}</p>
            <p>{dict.profile.emptyBody}</p>
            <Suspense fallback={null}>
              <OwnerEmptyCta profileId={profile.id} />
            </Suspense>
          </div>
        )}
      </section>
    </>
  );
}

export default async function PublicProfilePage({ params }: PageProps<"/[lang]/u/[username]">) {
  const { dict } = await getI18n();
  return (
    <article className="profile-page container">
      <Suspense
        fallback={
          <div className="profile-placeholder" role="status" aria-busy="true">
            <span className="visually-hidden">{dict.common.loading}</span>
          </div>
        }
      >
        <ProfileContent params={params} />
      </Suspense>
    </article>
  );
}
