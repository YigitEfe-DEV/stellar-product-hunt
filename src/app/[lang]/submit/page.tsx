import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth/user";
import { projects } from "@/lib/projects/repository";
import { SubmissionForm } from "@/components/submit/SubmissionForm";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.submit.metaTitle,
    description: dict.submit.metaDescription,
    alternates: localeAlternates(lang, "/submit"),
    robots: { index: false, follow: true },
    openGraph: {
      title: dict.submit.metaTitle,
      description: dict.submit.metaDescription,
      url: localeAlternates(lang, "/submit").canonical,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: dict.submit.metaTitle,
      description: dict.submit.metaDescription,
    },
  };
}

async function AccountNotice() {
  const { lang, dict } = await getI18n();
  const user = await getCurrentUser();
  const copy = dict.submit;
  return user ? (
    <p className="notice">
      <b>{copy.signedInTitle}</b>
      {copy.signedInBody}
    </p>
  ) : (
    <p className="notice">
      {copy.accountNeeded} <Link href={localizePath(lang, "/signup")}>{copy.createAccount}</Link>{" "}
      {copy.or}{" "}
      <Link href={`${localizePath(lang, "/login")}?next=${localizePath(lang, "/submit")}`}>
        {copy.logIn}
      </Link>
      .
    </p>
  );
}

export default async function SubmitPage() {
  const { dict } = await getI18n();
  const slugs = await projects.listSlugs();
  return (
    <section className="submit-page container" aria-labelledby="submit-title">
      <header className="submit-intro">
        <p className="eyebrow">{dict.submit.eyebrow}</p>
        <h1 id="submit-title">{dict.submit.title}</h1>
        <p className="lede">{dict.submit.lede}</p>
        <Suspense fallback={<div className="submit-actions-placeholder" />}>
          <AccountNotice />
        </Suspense>
      </header>
      <SubmissionForm existingSlugs={slugs} />
    </section>
  );
}
