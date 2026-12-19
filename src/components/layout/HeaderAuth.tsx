import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/user";
import { AccountMenu } from "./AccountMenu";
import { UserAvatar } from "./UserAvatar";

// Session-aware header actions. Rendered inside <Suspense> because it reads
// request cookies; the rest of the page can still be prerendered.
export async function HeaderAuth({ variant }: { variant: "desktop" | "mobile" }) {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link className="text-button" href="/login">
          Log in
        </Link>
        <Link className="button button-small" href="/signup">
          Create account
        </Link>
      </>
    );
  }

  if (variant === "desktop") return <AccountMenu user={user} />;

  return (
    <div className="mobile-account">
      <Link
        href={user.username ? `/u/${user.username}` : "/settings/profile"}
        className="mobile-identity"
      >
        <UserAvatar user={user} />
        <span>{user.name ?? (user.username ? `@${user.username}` : user.email)}</span>
      </Link>
      <form action={signOut}>
        <button type="submit" className="text-button">
          Log out
        </button>
      </form>
    </div>
  );
}

export function HeaderAuthFallback() {
  return <span className="header-auth-placeholder" aria-hidden="true" />;
}
