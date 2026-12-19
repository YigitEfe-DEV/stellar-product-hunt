import { Suspense } from "react";
import { BuiltOnStellar } from "@/components/brand/BuiltOnStellar";
import { BrandLink } from "./BrandLink";
import { HeaderAuth, HeaderAuthFallback } from "./HeaderAuth";
import { MobileMenu } from "./MobileMenu";
import { NavLinks, NavLinksFallback } from "./NavLinks";

export function Header() {
  return (
    <header className="topbar">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <BrandLink />
      <nav className="nav-links" aria-label="Main">
        <Suspense fallback={<NavLinksFallback />}>
          <NavLinks />
        </Suspense>
      </nav>
      <div className="header-actions">
        <BuiltOnStellar size="sm" className="header-built-on" />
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
