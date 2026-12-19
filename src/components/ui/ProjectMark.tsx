// Placeholder mark until projects upload logos (Phase 4): initials on a
// brand-colored tile. "StellarX" -> "SX", "Stellar Laboratory" -> "SL".
function initials(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  const capitals = name.match(/[A-Z]/g) ?? [];
  if (capitals.length > 1 && capitals.length < name.length) return capitals.slice(0, 2).join("");
  return name.charAt(0).toUpperCase();
}

export function ProjectMark({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span className={`project-mark project-mark-${size}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
