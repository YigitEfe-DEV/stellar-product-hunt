import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { getSupabaseEnv, isSupabaseConfigured } from "./env";

// Pages only for signed-out visitors, and pages that need a session.
const guestOnlyPaths = ["/login", "/signup", "/forgot-password"];
const protectedPaths = ["/reset-password", "/settings"];

function matches(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

// Refreshes the Supabase session on every request and writes the updated
// auth cookies to both the request (for Server Components) and the response
// (for the browser). Then applies optimistic route checks.
export async function updateSession(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.next({ request });
  }

  const { url, anonKey } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Do not run code between createServerClient and getClaims: getClaims
  // validates the token and refreshes it when it has expired.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims);
  const { pathname, searchParams } = request.nextUrl;

  if (isSignedIn && matches(pathname, guestOnlyPaths)) {
    const target = safeRedirectPath(searchParams.get("next"));
    return redirectWithCookies(request, response, target);
  }

  if (!isSignedIn && matches(pathname, protectedPaths)) {
    // The reset page needs the session from a recovery link; other
    // protected pages send visitors to log in and come back.
    const target =
      pathname === "/reset-password"
        ? "/forgot-password?error=session_expired"
        : `/login?next=${encodeURIComponent(pathname)}`;
    return redirectWithCookies(request, response, target);
  }

  return response;
}

function redirectWithCookies(request: NextRequest, source: NextResponse, target: string) {
  const redirect = NextResponse.redirect(new URL(target, request.url));
  for (const cookie of source.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}
