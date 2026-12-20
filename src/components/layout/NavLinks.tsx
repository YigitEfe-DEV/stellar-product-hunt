"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { localizePath, stripLocale } from "@/i18n/config";
import { navLinks } from "./nav-links";

function Links({ pathname }: { pathname: string | null }) {
  const { lang, dict } = useI18n();
  const path = pathname === null ? null : stripLocale(pathname);
  return (
    <>
      {navLinks.map((link) => {
        const active = path !== null && link.matches(path);
        return (
          <Link
            key={link.href}
            href={localizePath(lang, link.href)}
            className={active ? "active" : undefined}
            aria-current={active ? "page" : undefined}
          >
            {dict.nav[link.labelKey]}
          </Link>
        );
      })}
    </>
  );
}

export function NavLinks() {
  return <Links pathname={usePathname()} />;
}

// Suspense fallback: same links without an active state.
export function NavLinksFallback() {
  return <Links pathname={null} />;
}
