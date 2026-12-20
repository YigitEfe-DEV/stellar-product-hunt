import Link from "next/link";
import { localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

// Localized 404 inside the [lang] layout, for notFound() during client
// navigation. Full page loads of unknown URLs, and notFound() in the initial
// HTML, use app/global-not-found.tsx: with the root layout under [lang],
// Next.js has no layout above it to render a 404 document with.
export default async function NotFound() {
  const { lang, dict } = await getI18n();
  return (
    <section className="container error-page" aria-labelledby="not-found-title">
      <h1 id="not-found-title">{dict.notFound.title}</h1>
      <p className="lede">{dict.notFound.body}</p>
      <div className="submit-actions">
        <Link href={localizePath(lang, "/discover")} className="button">
          {dict.notFound.browse}
        </Link>
        <Link href={localizePath(lang, "/")} className="button-secondary">
          {dict.notFound.home}
        </Link>
      </div>
    </section>
  );
}
