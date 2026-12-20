"use client";

import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";
import { useUpvotes } from "@/lib/votes";

type UpvoteButtonProps = {
  slug: string;
  name: string;
  size?: "md" | "lg";
  /** Visible text next to the icon, for places where an icon alone is unclear. */
  label?: string;
};

export function UpvoteButton({ slug, name, size = "md", label }: UpvoteButtonProps) {
  const { dict } = useI18n();
  const { hasVoted, toggle } = useUpvotes();
  const voted = hasVoted(slug);

  return (
    <button
      type="button"
      className={`upvote upvote-${size}${voted ? " is-voted" : ""}`}
      aria-pressed={voted}
      aria-label={format(dict.discover.upvote, { name })}
      onClick={() => toggle(slug)}
    >
      <Icon name="upvote" size={size === "lg" ? 20 : 18} />
      {label ? <span className="upvote-label" aria-hidden="true">{label}</span> : null}
      {/* No count: votes live in this browser session until Phase 6 stores
          them, so any number here would read as a project-wide total. */}
    </button>
  );
}
