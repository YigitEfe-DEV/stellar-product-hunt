"use client";

import Link from "next/link";

// Shown when a page fails to load data, for example when Supabase is
// unreachable. Names the failure and offers a retry.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="container error-page" aria-labelledby="error-title">
      <h1 id="error-title">This page couldn’t load.</h1>
      <p className="lede">
        We couldn’t reach the database to load this page. Check your connection and try again.
      </p>
      <div className="submit-actions">
        <button type="button" className="button" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="button-secondary">
          Back to Discover
        </Link>
      </div>
    </section>
  );
}
