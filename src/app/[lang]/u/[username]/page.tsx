import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { Icon } from "@/components/ui/Icon";
import { localeAlternates, localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/user";
import { getProfileByUsername } from "@/lib/profiles/queries";
import { productName } from "@/lib/brand";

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
    openGraph: {
      type: "profile",
      title: name,
      description: profile.bio ?? undefined,
      url: localeAlternates(lang, `/u/${profile.username}`).canonical,
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} (@${profile.username})`,
      description:
        profile.bio ?? format(dict.profile.descriptionFallback, { name, product: productName }),
    },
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

async function ProfileContent({ params }: { params: PageProps<"/[lang]/u/[username]">["params"] }) {
  const { username } = await params;
  const { lang, dict } = await getI18n();
  const joinedFormat = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" });
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const name = profile.display_name ?? profile.username;
  const githubLogin = profile.github_url?.replace("https://github.com/", "");

  return (
    <>
      <header className="profile-header">
        <UserAvatar user={{ name, avatarUrl: profile.avatar_url }} size={96} lang={lang} />
        <div className="profile-heading">
          <h1>{name}</h1>
          <p className="profile-handle">@{profile.username}</p>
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
        <div className="empty-state">
          <p className="empty-title">{dict.profile.emptyTitle}</p>
          <p>{dict.profile.emptyBody}</p>
        </div>
      </section>
    </>
  );
}

export default function PublicProfilePage({ params }: PageProps<"/[lang]/u/[username]">) {
  return (
    <article className="profile-page container">
      <Suspense fallback={<div className="profile-placeholder" aria-busy="true" />}>
        <ProfileContent params={params} />
      </Suspense>
    </article>
  );
}
