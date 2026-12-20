import type { CSSProperties } from "react";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { seedProjects } from "@/lib/projects/seed";
import { BlackHole } from "./BlackHole";
import { StarField } from "./StarField";

// Decorative orbit for the auth pages: the brand black hole with a few
// ecosystem logos circling it on faint rings, filling the space under the
// intro copy. Seed listings only (static, no data fetching on auth pages).
// Hidden from assistive technology; still when motion is reduced.

type Body = { slug: string; ring: number; angle: number; duration: number };

// Ring sizes in px; each body sits on one ring at a starting angle. Outer
// rings turn more slowly, like the landing orbit.
const RINGS = [168, 238, 308];
const BODIES: Body[] = [
  { slug: "blend", ring: 0, angle: 20, duration: 46 },
  { slug: "lobstr", ring: 0, angle: 200, duration: 46 },
  { slug: "soroswap", ring: 1, angle: 110, duration: 70 },
  { slug: "aquarius", ring: 1, angle: 290, duration: 70 },
  { slug: "varial", ring: 2, angle: 60, duration: 96 },
  { slug: "reflector", ring: 2, angle: 180, duration: 96 },
  { slug: "stellarx", ring: 2, angle: 300, duration: 96 },
];

export function AuthOrbit() {
  const bodies = BODIES.flatMap((body) => {
    const project = seedProjects.find((p) => p.slug === body.slug);
    return project ? [{ ...body, project }] : [];
  });

  return (
    <div className="auth-orbit" aria-hidden="true">
      <StarField count={36} seed={19} className="auth-orbit-stars" />
      <div className="auth-orbit-system">
        {RINGS.map((size) => (
          <span key={size} className="auth-orbit-ring" style={{ "--ring-size": `${size}px` } as CSSProperties} />
        ))}
        <BlackHole className="auth-orbit-hole" />
        {bodies.map(({ project, ring, angle, duration }) => (
          <span
            key={project.slug}
            className="auth-orbit-arm"
            style={
              {
                "--ring-size": `${RINGS[ring]}px`,
                "--angle": `${angle}deg`,
                "--duration": `${duration}s`,
              } as CSSProperties
            }
          >
            <span className="auth-orbit-body">
              <ProjectMark name={project.name} logo={project.logo} />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
