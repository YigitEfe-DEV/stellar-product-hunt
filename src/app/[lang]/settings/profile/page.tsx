import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AmbassadorBadge } from "@/components/ambassador/AmbassadorBadge";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { ProfileForm } from "@/components/profiles/ProfileForm";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/user";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { socialMetadata } from "@/lib/metadata/social";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.settings.metaTitle,
    alternates: localeAlternates(lang, "/settings/profile"),
    robots: { index: false, follow: false },
    ...socialMetadata(lang, {
      title: dict.settings.metaTitle,
      description: dict.meta.description,
      path: "/settings/profile",
    }),
  };
}

async function ProfileSettings() {
  const { lang, dict } = await getI18n();
  const copy = dict.settings;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`${localizePath(lang, "/login")}?next=${localizePath(lang, "/settings/profile")}`);
  }

  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return (
      <p className="notice">
        <b>{copy.missingTitle}</b>
        {copy.missingBody}
      </p>
    );
  }

  return (
    <div className="settings-grid">
      <aside className="settings-identity">
        <UserAvatar
          user={{ name: profile.display_name ?? profile.username, avatarUrl: profile.avatar_url }}
          size={72}
          lang={lang}
        />
        <p className="settings-handle">@{profile.username}</p>
        {profile.is_ambassador ? (
          <AmbassadorBadge label={dict.ambassador.badgeShort} size="sm" />
        ) : null}
        <p className="settings-note">
          {profile.avatar_url ? copy.avatarFromGithub : copy.avatarInitials}
        </p>
        <Link href={localizePath(lang, `/u/${profile.username}`)} className="button-secondary">
          {copy.viewPublicProfile}
        </Link>
        <Link href={localizePath(lang, "/ambassador")} className="button-secondary">
          {copy.ambassadorLink}
        </Link>
      </aside>
      <ProfileForm
        initial={{
          username: profile.username,
          displayName: profile.display_name,
          bio: profile.bio,
          websiteUrl: profile.website_url,
          githubUrl: profile.github_url,
        }}
      />
    </div>
  );
}

export default async function ProfileSettingsPage() {
  const { dict } = await getI18n();
  return (
    <section className="settings-page container" aria-labelledby="settings-title">
      <h1 id="settings-title">{dict.settings.title}</h1>
      <p className="lede">{dict.settings.lede}</p>
      <Suspense
        fallback={
          <div className="settings-placeholder" role="status" aria-busy="true">
            <span className="visually-hidden">{dict.common.loading}</span>
          </div>
        }
      >
        <ProfileSettings />
      </Suspense>
    </section>
  );
}
