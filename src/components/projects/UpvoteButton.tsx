"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { useUpvotes } from "@/lib/votes/client";

type UpvoteButtonProps = {
  projectId?: string;
  slug: string;
  name: string;
  initialCount?: number;
  size?: "md" | "lg";
  /** Visible text next to the icon, for places where an icon alone is unclear. */
  label?: string;
};

export function UpvoteButton({
  projectId,
  slug,
  name,
  initialCount,
  size = "md",
  label,
}: UpvoteButtonProps) {
  const { lang, dict } = useI18n();
  const router = useRouter();
  const { usesServerVoting, hasVoted, votesFor, isPending, toggle } = useUpvotes();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const target = { id: projectId, slug, voteCount: initialCount };
  const showCount = usesServerVoting(target);
  const voted = hasVoted(target);
  const pending = isPending(projectId);
  const count = showCount ? votesFor(target) : 0;
  const formattedCount = showCount ? new Intl.NumberFormat(lang).format(count) : null;

  // Keep accessible name stable alongside aria-pressed (WCAG 2.5.3 Label in Name).
  const ariaLabel = showCount
    ? format(dict.discover.upvoteWithCount, {
        name,
        count: formattedCount ?? "0",
      })
    : format(dict.discover.upvote, { name });

  async function handleClick() {
    if (pending) return;
    setErrorMessage(null);
    const outcome = await toggle(target);
    if (!outcome.ok && outcome.reason === "auth_required") {
      const nextPath =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : localizePath(lang, "/discover");
      router.push(`${localizePath(lang, "/login")}?next=${encodeURIComponent(nextPath)}`);
      return;
    }
    if (!outcome.ok && outcome.reason === "failed") {
      setErrorMessage(dict.discover.voteError);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`upvote upvote-${size}${voted ? " is-voted" : ""}`}
        aria-pressed={voted}
        aria-disabled={pending || undefined}
        aria-busy={pending || undefined}
        aria-label={ariaLabel}
        onClick={handleClick}
      >
        <Icon name="upvote" size={size === "lg" ? 20 : 18} />
        {label ? (
          <span className="upvote-label" aria-hidden="true">
            {label}
          </span>
        ) : null}
        {formattedCount !== null ? (
          <span className="upvote-count" aria-hidden="true">
            {formattedCount}
          </span>
        ) : null}
      </button>
      {errorMessage ? (
        <span className="visually-hidden" role="status" aria-live="polite">
          {errorMessage}
        </span>
      ) : null}
    </>
  );
}
