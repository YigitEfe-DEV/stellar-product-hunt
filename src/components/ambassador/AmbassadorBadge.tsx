type AmbassadorBadgeProps = {
  label: string;
  size?: "sm" | "md";
};

// Displayed ONLY when public.profiles.is_ambassador === true after manual
// administrator approval.
export function AmbassadorBadge({ label, size = "md" }: AmbassadorBadgeProps) {
  return (
    <span className={`ambassador-badge ambassador-badge-${size}`}>
      <svg
        width={size === "sm" ? 12 : 14}
        height={size === "sm" ? 12 : 14}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 1.25L9.85 5.15L14.15 5.75L11.05 8.75L11.8 13L8 10.95L4.2 13L4.95 8.75L1.85 5.75L6.15 5.15L8 1.25Z"
          fill="currentColor"
        />
      </svg>
      <span>{label}</span>
    </span>
  );
}
