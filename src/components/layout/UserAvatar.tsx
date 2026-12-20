import Image from "next/image";

type AvatarSubject = {
  name: string | null;
  email?: string;
  avatarUrl: string | null;
};

// Uppercased with the page locale, so "ilker" becomes "İ" on /tr.
function initials({ name, email }: AvatarSubject, lang: string) {
  const source = name ?? email ?? "?";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return (parts[0]?.[0] ?? "?").concat(parts[1]?.[0] ?? "").toLocaleUpperCase(lang);
}

type UserAvatarProps = { user: AvatarSubject; size?: number; lang: string };

export function UserAvatar({ user, size = 32, lang }: UserAvatarProps) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  if (user.avatarUrl) {
    return (
      <Image
        className="avatar"
        src={user.avatarUrl}
        alt=""
        width={size}
        height={size}
        style={style}
        unoptimized
      />
    );
  }
  return (
    <span className="avatar avatar-initials" style={style} aria-hidden="true">
      {initials(user, lang)}
    </span>
  );
}
