"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { navLinks } from "./nav-links";

// Menu button and panel for narrow screens. `accountSlot` holds the
// server-rendered auth actions. Any link or submit inside closes the panel.
export function MobileMenu({ accountSlot }: { accountSlot: ReactNode }) {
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
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(!open)}
      >
        <Icon name={open ? "close" : "menu"} size={22} />
      </button>
      <div id="mobile-menu" className="mobile-menu" hidden={!open} onClick={closeOnAction}>
        <nav className="mobile-nav" aria-label="Mobile">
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
