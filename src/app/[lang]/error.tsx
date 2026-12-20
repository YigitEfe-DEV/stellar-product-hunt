"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";

// Shown when a page fails to load data, for example when Supabase is
// unreachable. Names the failure and offers a retry.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { lang, dict } = useI18n();
  return (
    <section className="container error-page" aria-labelledby="error-title">
      <h1 id="error-title">{dict.errorPage.title}</h1>
      <p className="lede">{dict.errorPage.body}</p>
      <div className="submit-actions">
        <button type="button" className="button" onClick={reset}>
          {dict.errorPage.retry}
        </button>
        <Link href={localizePath(lang, "/discover")} className="button-secondary">
          {dict.errorPage.back}
        </Link>
      </div>
    </section>
  );
}
