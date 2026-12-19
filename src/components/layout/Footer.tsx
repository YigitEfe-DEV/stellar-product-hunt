import Link from "next/link";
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
          <Link href="/">Discover</Link>
          <Link href="/submit">Submit a project</Link>
          <Link href="/signup">Create account</Link>
        </nav>
        <p className="footer-note">
          Independent community project. Not affiliated with the Stellar Development Foundation.
        </p>
      </div>
    </footer>
  );
}
