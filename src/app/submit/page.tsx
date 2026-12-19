import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/ui/Icon";
import { getCurrentUser } from "@/lib/auth/user";

export const metadata: Metadata = {
  title: "Submit a project",
  description: "List your Stellar project in the community directory.",
  robots: { index: false, follow: true },
};

const requirements = [
  { title: "Name and one-line description", detail: "What it is, in a sentence." },
  { title: "Category and status", detail: "For example DeFi on mainnet, or a wallet on testnet." },
  { title: "Links", detail: "Website or demo, plus the GitHub repository if it’s open source." },
  { title: "Logo and cover image", detail: "Square logo; a wide screenshot or cover." },
  { title: "Builders", detail: "The team members to show on the listing." },
];

async function SubmitAction() {
  const user = await getCurrentUser();

  if (user) {
    return (
      <p className="notice">
        <b>You’re signed in.</b> When submissions open, the form will appear on this page.
      </p>
    );
  }

  return (
    <div className="submit-actions">
      <Link href="/signup" className="button">
        Create a free account <Icon name="arrowRight" />
      </Link>
      <Link href="/login?next=/submit" className="button-secondary">
        Log in
      </Link>
    </div>
  );
}

export default function SubmitPage() {
  return (
    <section className="submit-page container" aria-labelledby="submit-title">
      <div className="submit-intro">
        <p className="eyebrow">Submit a project</p>
        <h1 id="submit-title">List your work on Stellar / Hunt</h1>
        <p className="lede">
          Listing is free for every project building on Stellar. Project submission isn’t open
          yet: it arrives in the next release. Create an account now so you’re ready.
        </p>
        <Suspense fallback={<div className="submit-actions-placeholder" />}>
          <SubmitAction />
        </Suspense>
      </div>
      <div className="submit-checklist">
        <h2>What you’ll need</h2>
        <ol>
          {requirements.map((item) => (
            <li key={item.title}>
              <b>{item.title}</b>
              <span>{item.detail}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
