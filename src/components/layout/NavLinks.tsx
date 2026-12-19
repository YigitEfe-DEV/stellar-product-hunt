"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks } from "./nav-links";

function Links({ pathname }: { pathname: string | null }) {
  return (
    <>
      {navLinks.map((link) => {
        const active = pathname !== null && link.matches(pathname);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={active ? "active" : undefined}
            aria-current={active ? "page" : undefined}
          >
            {link.label}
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
