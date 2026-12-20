import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { getAdminDashboardData } from "@/lib/admin/queries";
import { getCurrentUser } from "@/lib/auth/user";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return {
    title: dict.admin.metaTitle,
    description: dict.admin.metaDescription,
    robots: { index: false, follow: false },
  };
}

async function AdminContent() {
  const { lang, dict } = await getI18n();
  const copy = dict.admin;

  // Call getCurrentUser() before reading env vars so connection() runs first
  // under Next.js cacheComponents / PPR.
  const user = await getCurrentUser();

  if (!isSupabaseConfigured()) {
    return (
      <p className="notice">
        <b>{copy.unconfiguredTitle}</b> {copy.unconfiguredBody}
      </p>
    );
  }

  if (!user) {
    const nextPath = encodeURIComponent(localizePath(lang, "/admin"));
    redirect(`${localizePath(lang, "/login")}?next=${nextPath}`);
  }

  if (user.role !== "admin") {
    return (
      <section className="admin-restricted" aria-labelledby="admin-forbidden-heading">
        <h2 id="admin-forbidden-heading">{copy.forbiddenTitle}</h2>
        <p>{copy.forbiddenBody}</p>
        <Link href={localizePath(lang, "/discover")} className="button-secondary">
          {copy.backHome}
        </Link>
      </section>
    );
  }

  const data = await getAdminDashboardData();
  if (!data.available) {
    return (
      <p className="notice">
        <b>{copy.unconfiguredTitle}</b> {copy.unconfiguredBody}
      </p>
    );
  }

  return (
    <AdminDashboardClient
      initialApplications={data.applications}
      initialProjects={data.projects}
      initialComments={data.comments}
      initialMembers={data.members}
      loadError={data.error}
    />
  );
}

export default async function AdminPage() {
  const { dict } = await getI18n();
  const copy = dict.admin;

  return (
    <section className="admin-page container" aria-labelledby="admin-title">
      <p className="eyebrow">{copy.eyebrow}</p>
      <h1 id="admin-title">{copy.title}</h1>
      <p className="lede">{copy.lede}</p>
      <Suspense
        fallback={
          <div className="skeleton skeleton-row" role="status" aria-busy="true">
            <span className="visually-hidden">{dict.common.loading}</span>
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </section>
  );
}
