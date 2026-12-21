import { HeroCore } from "./hero3d/HeroCore";
import { ShootingStars } from "./ShootingStars";
import { StarField } from "./StarField";

// Quiet background for the directory hero: sparse stars, a rare shooting
// star and faint orbits with small bodies on the right, away from the text, around
// the 3D Stellar mark in a gold glow.
export function HeroSky() {
  return (
    <div className="hero-sky" aria-hidden="true">
      <StarField count={70} seed={3} />
      <ShootingStars
        streaks={[
          { top: "14%", left: "36%", angle: 22, duration: 15, delay: 4 },
          { top: "8%", left: "68%", angle: 30, duration: 23, delay: 12 },
        ]}
      />
      <div className="hero-orbits">
        <span className="hero-orbit" style={{ "--size": "240px", "--duration": "48s", "--angle": "40deg" } as React.CSSProperties} />
        <span className="hero-orbit" style={{ "--size": "380px", "--duration": "80s", "--angle": "200deg" } as React.CSSProperties} />
        <span className="hero-orbit" style={{ "--size": "520px", "--duration": "120s", "--angle": "300deg" } as React.CSSProperties} />
        <HeroCore />
      </div>
    </div>
  );
}
