import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { Icon } from "@/components/ui/Icon";
import { getCurrentUser } from "@/lib/auth/user";
import { getProfileByUsername } from "@/lib/profiles/queries";
import { productName } from "@/lib/brand";

export async function generateMetadata({
  params,
}: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) return { title: "Profile not found", robots: { index: false } };

  const name = profile.display_name ?? `@${profile.username}`;
  return {
    title: `${name} (@${profile.username})`,
    description: profile.bio ?? `${name} on ${productName}.`,
    alternates: { canonical: `/u/${profile.username}` },
    // Profiles stay out of search results until members can choose to be
    // listed; links on them are still followed.
    robots: { index: false, follow: true },
    openGraph: { type: "profile", title: name, description: profile.bio ?? undefined },
  };
}

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const joinedFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });

async function OwnerActions({ profileId }: { profileId: string }) {
  const user = await getCurrentUser();
  if (user?.id !== profileId) return null;
  return (
    <Link href="/settings/profile" className="button-secondary">
      Edit profile
    </Link>
  );
}

async function ProfileContent({ params }: { params: PageProps<"/u/[username]">["params"] }) {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const name = profile.display_name ?? profile.username;
  const githubLogin = profile.github_url?.replace("https://github.com/", "");

  return (
    <>
      <header className="profile-header">
        <UserAvatar user={{ name, avatarUrl: profile.avatar_url }} size={96} />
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
            <li>Joined {joinedFormat.format(new Date(profile.created_at))}</li>
          </ul>
        </div>
        <Suspense fallback={null}>
          <OwnerActions profileId={profile.id} />
        </Suspense>
      </header>

      <section className="profile-section" aria-labelledby="profile-projects-title">
        <h2 id="profile-projects-title">Projects</h2>
        <div className="empty-state">
          <p className="empty-title">No projects yet.</p>
          <p>Projects this builder submits will be listed here once project submission opens.</p>
        </div>
      </section>
    </>
  );
}

export default function PublicProfilePage({ params }: PageProps<"/u/[username]">) {
  return (
    <article className="profile-page container">
      <Suspense fallback={<div className="profile-placeholder" aria-busy="true" />}>
        <ProfileContent params={params} />
      </Suspense>
    </article>
  );
}
