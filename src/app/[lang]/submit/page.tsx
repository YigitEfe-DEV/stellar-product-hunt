import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/user";
import { projects } from "@/lib/projects/repository";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { SubmissionForm } from "@/components/submit/SubmissionForm";
import { socialMetadata } from "@/lib/metadata/social";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.submit.metaTitle,
    description: dict.submit.metaDescription,
    alternates: localeAlternates(lang, "/submit"),
    robots: { index: false, follow: true },
    ...socialMetadata(lang, {
      title: dict.submit.metaTitle,
      description: dict.submit.metaDescription,
      path: "/submit",
    }),
  };
}

async function SubmitWorkspace({ slugs }: { slugs: string[] }) {
  const { lang, dict } = await getI18n();
  const configured = isSupabaseConfigured();
  const user = await getCurrentUser();
  const canPublish = configured && Boolean(user);
  const copy = dict.submit;

  return (
    <>
      <header className="submit-intro">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1 id="submit-title">{copy.title}</h1>
        <p className="lede">{canPublish ? copy.ledePublish : copy.lede}</p>
        {user ? (
          <p className="notice">
            <b>{copy.signedInTitle}</b>
            {configured ? copy.signedInPublishBody : copy.signedInBody}
          </p>
        ) : (
          <p className="notice">
            {configured ? copy.accountNeededPublish : copy.accountNeeded}{" "}
            <Link href={localizePath(lang, "/signup")}>{copy.createAccount}</Link> {copy.or}{" "}
            <Link href={`${localizePath(lang, "/login")}?next=${localizePath(lang, "/submit")}`}>
              {copy.logIn}
            </Link>
            .
          </p>
        )}
      </header>
      <SubmissionForm
        existingSlugs={slugs}
        canPublish={canPublish}
        defaultMember={user ? { name: user.name, username: user.username } : undefined}
      />
    </>
  );
}

export default async function SubmitPage() {
  const { dict } = await getI18n();
  const slugs = await projects.listSlugs();
  return (
    <section className="submit-page container" aria-labelledby="submit-title">
      <Suspense
        fallback={
          <>
            <header className="submit-intro">
              <p className="eyebrow">{dict.submit.eyebrow}</p>
              <h1 id="submit-title">{dict.submit.title}</h1>
              <p className="lede">{dict.submit.lede}</p>
              <div className="submit-actions-placeholder" />
            </header>
            <SubmissionForm existingSlugs={slugs} />
          </>
        }
      >
        <SubmitWorkspace slugs={slugs} />
      </Suspense>
    </section>
  );
}
