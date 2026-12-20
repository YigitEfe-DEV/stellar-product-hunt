import Link from "next/link";
import { BuiltOnStellar } from "@/components/brand/BuiltOnStellar";
import { localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { BrandLink } from "./BrandLink";

export async function Footer() {
  const { lang, dict } = await getI18n();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <BrandLink />
          <p>{dict.footer.tagline}</p>
        </div>
        <nav className="footer-nav" aria-label={dict.footer.label}>
          <Link href={localizePath(lang, "/discover")}>{dict.footer.discover}</Link>
          <Link href={localizePath(lang, "/submit")}>{dict.footer.submit}</Link>
          <Link href={localizePath(lang, "/ambassador")}>{dict.footer.ambassador}</Link>
          <Link href={localizePath(lang, "/signup")}>{dict.footer.createAccount}</Link>
        </nav>
        <div className="footer-note">
          <p>{dict.footer.disclaimer}</p>
          <BuiltOnStellar />
        </div>
      </div>
    </footer>
  );
}
