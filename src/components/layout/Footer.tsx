import Link from "next/link";
import { BuiltOnStellar, independenceDisclaimer } from "@/components/brand/BuiltOnStellar";
import { BrandLink } from "./BrandLink";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <BrandLink />
          <p>A community directory for people building on Stellar.</p>
        </div>
        <nav className="footer-nav" aria-label="Footer">
          <Link href="/discover">Discover</Link>
          <Link href="/submit">Submit a project</Link>
          <Link href="/signup">Create account</Link>
        </nav>
        <div className="footer-note">
          <p>{independenceDisclaimer}</p>
          <BuiltOnStellar />
        </div>
      </div>
    </footer>
  );
}
