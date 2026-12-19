import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

export function SubmitProjectCta() {
  return (
    <aside className="cta-band" aria-labelledby="submit-cta-title">
      <div>
        <p className="eyebrow">Missing a project?</p>
        <h2 id="submit-cta-title">Building on Stellar? List it here.</h2>
        <p>Submissions open soon. Listing is free for every Stellar project.</p>
      </div>
      <Link className="button" href="/submit">
        See what you’ll need <Icon name="arrowRight" />
      </Link>
    </aside>
  );
}
