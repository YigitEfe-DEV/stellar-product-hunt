import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/user";
import { projects } from "@/lib/projects/repository";
import { SubmissionForm } from "@/components/submit/SubmissionForm";

export const metadata: Metadata = {
  title: "Submit a project",
  description: "Preview your Stellar project listing.",
  robots: { index: false, follow: true },
};
async function AccountNotice() {
  const user = await getCurrentUser();
  return user ? (
    <p className="notice">
      <b>You’re signed in.</b> You’re ready to publish when the database is connected.
    </p>
  ) : (
    <p className="notice">
      Publishing will require an account. <Link href="/signup">Create account</Link> or{" "}
      <Link href="/login?next=/submit">log in</Link>.
    </p>
  );
}
export default async function SubmitPage() {
  const slugs = await projects.listSlugs();
  return (
    <section className="submit-page container" aria-labelledby="submit-title">
      <header className="submit-intro">
        <p className="eyebrow">Submit a project</p>
        <h1 id="submit-title">Tell the community what you’re building</h1>
        <p className="lede">Create a listing preview and check how your project will look.</p>
        <Suspense fallback={<div className="submit-actions-placeholder" />}>
          <AccountNotice />
        </Suspense>
      </header>
      <SubmissionForm existingSlugs={slugs} />
    </section>
  );
}
