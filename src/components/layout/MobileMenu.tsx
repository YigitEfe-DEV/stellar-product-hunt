"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { navLinks } from "./nav-links";

// Menu button and panel for narrow screens. `accountSlot` holds the
// server-rendered auth actions.
export function MobileMenu({ accountSlot }: { accountSlot: ReactNode }) {
  const pathname = usePathname();
  // Remember which page the menu was opened on, so it closes after navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenOn(null);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="menu-button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(!open)}
      >
        {open ? "✕" : "☰"}
      </button>
      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <nav className="mobile-nav" onClick={() => setOpen(false)}>
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mobile-actions">{accountSlot}</div>
      </div>
    </>
  );
}
