import Link from "next/link";
import { localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/user";
import { AccountMenu } from "./AccountMenu";
import { UserAvatar } from "./UserAvatar";

// Session-aware header actions. Rendered inside <Suspense> because it reads
// request cookies; the rest of the page can still be prerendered.
export async function HeaderAuth({ variant }: { variant: "desktop" | "mobile" }) {
  const { lang, dict } = await getI18n();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link className="text-button" href={localizePath(lang, "/login")}>
          {dict.nav.logIn}
        </Link>
        <Link className="button button-small" href={localizePath(lang, "/signup")}>
          {dict.nav.createAccount}
        </Link>
      </>
    );
  }

  if (variant === "desktop") return <AccountMenu user={user} />;

  return (
    <div className="mobile-account">
      <Link
        href={localizePath(lang, user.username ? `/u/${user.username}` : "/settings/profile")}
        className="mobile-identity"
      >
        <UserAvatar user={user} lang={lang} />
        <span>{user.name ?? (user.username ? `@${user.username}` : user.email)}</span>
      </Link>
      {user.role === "admin" ? (
        <Link href={localizePath(lang, "/admin")} className="text-button">
          {dict.nav.adminDashboard}
        </Link>
      ) : null}
      <form action={signOut}>
        <input type="hidden" name="lang" value={lang} />
        <button type="submit" className="text-button">
          {dict.nav.logOut}
        </button>
      </form>
    </div>
  );
}

export function HeaderAuthFallback() {
  return <span className="header-auth-placeholder" aria-hidden="true" />;
}
