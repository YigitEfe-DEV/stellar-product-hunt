"use client";

import { Icon } from "@/components/ui/Icon";
import { useUpvotes } from "@/lib/votes";

type UpvoteButtonProps = {
  slug: string;
  name: string;
  size?: "md" | "lg";
};

export function UpvoteButton({ slug, name, size = "md" }: UpvoteButtonProps) {
  const { hasVoted, votesFor, toggle } = useUpvotes();
  const voted = hasVoted(slug);
  const count = votesFor(slug);

  return (
    <button
      type="button"
      className={`upvote upvote-${size}${voted ? " is-voted" : ""}`}
      aria-pressed={voted}
      aria-label={`Upvote ${name}, ${count} ${count === 1 ? "upvote" : "upvotes"}`}
      onClick={() => toggle(slug)}
    >
      <Icon name="upvote" size={size === "lg" ? 20 : 18} />
      {count > 0 ? <span className="upvote-count">{count}</span> : null}
    </button>
  );
}
