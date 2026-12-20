"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { navLinks } from "./nav-links";

// Menu button and panel for narrow screens. `accountSlot` holds the
// server-rendered auth actions and `languageSlot` the language switcher.
// Any link or submit inside closes the panel.
export function MobileMenu({
  accountSlot,
  languageSlot,
}: {
  accountSlot: ReactNode;
  languageSlot: ReactNode;
}) {
  const { lang, dict } = useI18n();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  function closeOnAction(event: React.MouseEvent) {
    const target = event.target as HTMLElement;
    if (target.closest("a, button[type='submit']")) setOpen(false);
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="menu-button"
        aria-label={open ? dict.nav.closeMenu : dict.nav.openMenu}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(!open)}
      >
        <Icon name={open ? "close" : "menu"} size={22} />
      </button>
      <div id="mobile-menu" className="mobile-menu" hidden={!open} onClick={closeOnAction}>
        <nav className="mobile-nav" aria-label={dict.nav.mobile}>
          {navLinks.map((link) => (
            <Link key={link.href} href={localizePath(lang, link.href)}>
              {dict.nav[link.labelKey]}
            </Link>
          ))}
        </nav>
        <div className="mobile-actions">{accountSlot}</div>
        <div className="mobile-language">{languageSlot}</div>
      </div>
    </>
  );
}
