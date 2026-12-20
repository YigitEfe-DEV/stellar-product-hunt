import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

export async function SubmitProjectCta() {
  const { lang, dict } = await getI18n();
  return (
    <aside className="cta-band" aria-labelledby="submit-cta-title">
      <div>
        <p className="eyebrow">{dict.cta.eyebrow}</p>
        <h2 id="submit-cta-title">{dict.cta.title}</h2>
        <p>{dict.cta.body}</p>
      </div>
      <Link className="button" href={localizePath(lang, "/submit")}>
        {dict.cta.action} <Icon name="arrowRight" />
      </Link>
    </aside>
  );
}
