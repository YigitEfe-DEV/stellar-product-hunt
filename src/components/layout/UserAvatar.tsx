import Image from "next/image";
import type { SessionUser } from "@/lib/auth/user";

function initials(user: SessionUser) {
  const source = user.name ?? user.email;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return (parts[0]?.[0] ?? "?").concat(parts[1]?.[0] ?? "").toUpperCase();
}

export function UserAvatar({ user }: { user: SessionUser }) {
  if (user.avatarUrl) {
    return (
      <Image className="avatar" src={user.avatarUrl} alt="" width={32} height={32} unoptimized />
    );
  }
  return (
    <span className="avatar avatar-initials" aria-hidden="true">
      {initials(user)}
    </span>
  );
}
