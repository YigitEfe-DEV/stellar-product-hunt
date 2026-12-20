import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AmbassadorApplicationClient } from "@/components/ambassador/AmbassadorApplicationClient";
import { FormMessage } from "@/components/auth/FormMessage";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { getMyAmbassadorApplications } from "@/lib/ambassador/queries";
import { getCurrentUser } from "@/lib/auth/user";
import { socialMetadata } from "@/lib/metadata/social";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.ambassador.metaTitle,
    description: dict.ambassador.metaDescription,
    alternates: localeAlternates(lang, "/ambassador"),
    ...socialMetadata(lang, {
      title: dict.ambassador.metaTitle,
      description: dict.ambassador.metaDescription,
      path: "/ambassador",
    }),
  };
}

async function AmbassadorStatusContent() {
  const { lang, dict } = await getI18n();
  const copy = dict.ambassador;

  // Call getCurrentUser() first so connection() runs before reading env vars
  // (keeps the page dynamic under Next.js cacheComponents / PPR).
  const user = await getCurrentUser();

  if (!isSupabaseConfigured()) {
    return (
      <p className="notice">
        <b>{copy.unconfiguredTitle}</b> {copy.unconfiguredBody}
      </p>
    );
  }

  if (!user) {
    const nextPath = encodeURIComponent(localizePath(lang, "/ambassador"));
    return (
      <div className="ambassador-card">
        <p>{copy.signInPrompt}</p>
        <div className="ambassador-auth-actions">
          <Link href={`${localizePath(lang, "/login")}?next=${nextPath}`} className="button">
            {copy.signInAction}
          </Link>
          <Link
            href={`${localizePath(lang, "/signup")}?next=${nextPath}`}
            className="button-secondary"
          >
            {copy.createAccountAction}
          </Link>
        </div>
      </div>
    );
  }

  const { available, error, applications } = await getMyAmbassadorApplications();
  if (!available) {
    return (
      <p className="notice">
        <b>{copy.unconfiguredTitle}</b> {copy.unconfiguredBody}
      </p>
    );
  }
  if (error) {
    return <FormMessage error={copy.errorFailed} />;
  }

  return (
    <AmbassadorApplicationClient
      isAmbassador={user.isAmbassador}
      username={user.username}
      initialApplications={applications}
    />
  );
}

export default async function AmbassadorPage() {
  const { dict } = await getI18n();
  const copy = dict.ambassador;

  return (
    <section className="ambassador-page container" aria-labelledby="ambassador-title">
      <p className="eyebrow">{copy.eyebrow}</p>
      <h1 id="ambassador-title">{copy.title}</h1>
      <p className="lede">{copy.lede}</p>
      <Suspense
        fallback={
          <div className="ambassador-flow" role="status" aria-busy="true">
            <span className="visually-hidden">{dict.common.loading}</span>
            <div className="skeleton skeleton-row" aria-hidden="true" />
          </div>
        }
      >
        <AmbassadorStatusContent />
      </Suspense>
    </section>
  );
}
