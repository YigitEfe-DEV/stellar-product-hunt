import Link from "next/link";
import { HeroSky } from "@/components/space/HeroSky";
import { Icon } from "@/components/ui/Icon";
import { localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

export async function Hero() {
  const { lang, dict } = await getI18n();
  const { hero } = dict;
  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroSky />
      <div className="hero-copy container">
        <p className="eyebrow">{hero.eyebrow}</p>
        <h1 id="hero-title">
          {hero.titleBefore}
          <em>{hero.titleEmphasis}</em>
          {hero.titleAfter}
        </h1>
        <p className="lede">{hero.lede}</p>
        <div className="hero-actions">
          <Link href="#discover" className="button">
            {hero.explore} <Icon name="arrowDown" />
          </Link>
          <Link href={localizePath(lang, "/submit")} className="button-secondary">
            {hero.submit}
          </Link>
        </div>
      </div>
    </section>
  );
}
