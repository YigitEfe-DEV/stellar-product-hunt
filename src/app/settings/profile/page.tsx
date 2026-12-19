import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { ProfileForm } from "@/components/profiles/ProfileForm";
import { getCurrentUser } from "@/lib/auth/user";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Edit profile",
  robots: { index: false, follow: false },
};

async function ProfileSettings() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings/profile");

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
        <b>Your profile hasn’t been created yet.</b> The profiles database migration hasn’t been
        applied to this Supabase project. See “Supabase setup” in the README.
      </p>
    );
  }

  return (
    <div className="settings-grid">
      <aside className="settings-identity">
        <UserAvatar user={{ name: profile.display_name ?? profile.username, avatarUrl: profile.avatar_url }} size={72} />
        <p className="settings-handle">@{profile.username}</p>
        <p className="settings-note">
          {profile.avatar_url
            ? "Your avatar comes from GitHub."
            : "Your initials are shown until avatar uploads are available."}
        </p>
        <Link href={`/u/${profile.username}`} className="button-secondary">
          View public profile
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

export default function ProfileSettingsPage() {
  return (
    <section className="settings-page container" aria-labelledby="settings-title">
      <h1 id="settings-title">Edit profile</h1>
      <p className="lede">This is what other builders see on your public profile.</p>
      <Suspense fallback={<div className="settings-placeholder" aria-busy="true" />}>
        <ProfileSettings />
      </Suspense>
    </section>
  );
}
