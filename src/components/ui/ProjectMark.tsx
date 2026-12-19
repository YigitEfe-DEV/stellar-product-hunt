import Image from "next/image";
import type { ProjectImage } from "@/lib/projects/types";

// Project identity tile: the project's logo when it has one, otherwise its
// initials on a brand-colored tile. "StellarX" -> "SX", "Stellar Laboratory"
// -> "SL". Always decorative: the project name is shown next to it.
function initials(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  const capitals = name.match(/[A-Z]/g) ?? [];
  if (capitals.length > 1 && capitals.length < name.length) return capitals.slice(0, 2).join("");
  return name.charAt(0).toUpperCase() || "?";
}

type ProjectMarkProps = {
  name: string;
  logo?: ProjectImage;
  size?: "md" | "lg";
};

export function ProjectMark({ name, logo, size = "md" }: ProjectMarkProps) {
  if (logo?.src) {
    return (
      <span className={`project-mark project-mark-${size} project-mark-image`} aria-hidden="true">
        {/* unoptimized: logos can be /public files, https URLs from any host
            or blob: URLs from a local submission preview, which the image
            optimizer cannot fetch. Seed logos are already at most 256 px. */}
        <Image src={logo.src} alt="" fill sizes={size === "lg" ? "88px" : "48px"} unoptimized />
      </span>
    );
  }

  return (
    <span className={`project-mark project-mark-${size}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
