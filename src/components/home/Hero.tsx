import Link from "next/link";
import { HeroSky } from "@/components/space/HeroSky";
import { Icon } from "@/components/ui/Icon";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroSky />
      <div className="hero-copy container">
        <p className="eyebrow">Stellar ecosystem directory</p>
        <h1 id="hero-title">
          Find what’s being built on <em>Stellar.</em>
        </h1>
        <p className="lede">
          A community directory of Stellar projects and the builders behind them. Browse by
          category, upvote what you use, and list your own work.
        </p>
        <div className="hero-actions">
          <Link href="#discover" className="button">
            Explore projects <Icon name="arrowDown" />
          </Link>
          <Link href="/submit" className="button-secondary">
            Submit a project
          </Link>
        </div>
      </div>
    </section>
  );
}
