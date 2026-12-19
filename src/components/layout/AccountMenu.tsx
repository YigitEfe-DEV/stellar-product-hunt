"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { signOut } from "@/lib/auth/actions";
import type { SessionUser } from "@/lib/auth/user";
import { UserAvatar } from "./UserAvatar";

export function AccountMenu({ user }: { user: SessionUser }) {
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
        aria-label="Open account menu"
        onClick={() => setOpen((value) => !value)}
      >
        <UserAvatar user={user} />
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
            <Link href={`/u/${user.username}`} className="account-item">
              Your profile
            </Link>
          ) : null}
          <Link href="/settings/profile" className="account-item">
            Edit profile
          </Link>
          <form action={signOut}>
            <button type="submit" className="account-item">
              Log out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
