"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { signOut } from "@/lib/auth/actions";
import type { SessionUser } from "@/lib/auth/user";
import { UserAvatar } from "./UserAvatar";

export function AccountMenu({ user }: { user: SessionUser }) {
  const { lang, dict } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function closeOnAction(event: React.MouseEvent) {
    if ((event.target as HTMLElement).closest("a, button")) setOpen(false);
  }

  return (
    <div className="account-menu" ref={containerRef}>
      <button
        type="button"
        className="account-trigger"
        aria-expanded={open}
        aria-label={dict.nav.openAccountMenu}
        onClick={() => setOpen((value) => !value)}
      >
        <UserAvatar user={user} lang={lang} />
        <Icon name="chevronDown" size={14} />
      </button>
      {open ? (
        // A disclosure, not an ARIA menu: plain links and a button in tab order.
        <div className="account-dropdown" onClick={closeOnAction}>
          <div className="account-identity">
            {user.name ? <b>{user.name}</b> : null}
            {user.username ? <span>@{user.username}</span> : null}
            <span>{user.email}</span>
          </div>
          {user.username ? (
            <Link href={localizePath(lang, `/u/${user.username}`)} className="account-item">
              {dict.nav.yourProfile}
            </Link>
          ) : null}
          <Link href={localizePath(lang, "/settings/profile")} className="account-item">
            {dict.nav.editProfile}
          </Link>
          {user.role === "admin" ? (
            <Link href={localizePath(lang, "/admin")} className="account-item">
              {dict.nav.adminDashboard}
            </Link>
          ) : null}
          <form action={signOut}>
            <input type="hidden" name="lang" value={lang} />
            <button type="submit" className="account-item">
              {dict.nav.logOut}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
