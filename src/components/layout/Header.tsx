import Link from "next/link";
import { Suspense } from "react";
import { BrandLink } from "./BrandLink";
import { HeaderAuth, HeaderAuthFallback } from "./HeaderAuth";
import { MobileMenu } from "./MobileMenu";
import { navLinks } from "./nav-links";

export function Header() {
  return (
    <header className="topbar">
      <BrandLink />
      <nav className="nav-links">
        {navLinks.map((link, index) => (
          <Link key={link.href} href={link.href} className={index === 0 ? "active" : undefined}>
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="header-actions">
        <Suspense fallback={<HeaderAuthFallback />}>
          <HeaderAuth variant="desktop" />
        </Suspense>
      </div>
      <MobileMenu
        accountSlot={
          <Suspense fallback={<HeaderAuthFallback />}>
            <HeaderAuth variant="mobile" />
          </Suspense>
        }
      />
    </header>
  );
}
