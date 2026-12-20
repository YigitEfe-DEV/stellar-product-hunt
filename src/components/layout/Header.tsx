import { Suspense } from "react";
import { BuiltOnStellar } from "@/components/brand/BuiltOnStellar";
import { getI18n } from "@/i18n/server";
import { BrandLink } from "./BrandLink";
import { HeaderAuth, HeaderAuthFallback } from "./HeaderAuth";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";
import { NavLinks, NavLinksFallback } from "./NavLinks";

export async function Header() {
  const { dict } = await getI18n();
  return (
    <header className="topbar">
      <a href="#main" className="skip-link">
        {dict.common.skipToContent}
      </a>
      <BrandLink />
      <nav className="nav-links" aria-label={dict.nav.main}>
        <Suspense fallback={<NavLinksFallback />}>
          <NavLinks />
        </Suspense>
      </nav>
      <div className="header-actions">
        <BuiltOnStellar size="sm" className="header-built-on" />
        <LanguageSwitcher />
        <Suspense fallback={<HeaderAuthFallback />}>
          <HeaderAuth variant="desktop" />
        </Suspense>
      </div>
      <MobileMenu
        languageSlot={<LanguageSwitcher />}
        accountSlot={
          <Suspense fallback={<HeaderAuthFallback />}>
            <HeaderAuth variant="mobile" />
          </Suspense>
        }
      />
    </header>
  );
}
