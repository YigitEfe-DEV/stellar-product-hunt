import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { localizePath, type Locale } from "@/i18n/config";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { getSupabaseEnv, isSupabaseConfigured } from "./env";

// Pages only for signed-out visitors, and pages that need a session.
// Locale-free paths: "/tr/login" is checked as "/login".
const guestOnlyPaths = ["/login", "/signup", "/forgot-password"];
const protectedPaths = ["/reset-password", "/settings", "/admin"];

function matches(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function isProtectedPath(pathname: string) {
  return matches(pathname, protectedPaths) || /^\/projects\/[^/]+\/edit\/?$/.test(pathname);
}

export type SessionRoute = {
  lang: Locale;
  // Locale-free path of the page, for the guest-only and protected checks.
  path: string;
  // Public path the visitor asked for ("/tr/settings/profile"), used as ?next=.
  publicPath: string;
  // Builds the response the proxy wants to send (next, rewrite or redirect).
  // Called again whenever Supabase refreshes the session, so the refreshed
  // request cookies reach Server Components.
  respond: () => NextResponse;
  // False when `respond` is a redirect: route checks run on the next request.
  checkAccess: boolean;
};

// Refreshes the Supabase session on every request and writes the updated
// auth cookies to both the request (for Server Components) and the response
// (for the browser), whether that response is a rewrite, a pass-through or a
// redirect. Then applies optimistic route checks.
export async function updateSession(request: NextRequest, route: SessionRoute) {
  if (!isSupabaseConfigured()) return route.respond();

  const { url, anonKey } = getSupabaseEnv();
  let response = route.respond();
  let sessionHeaders: Record<string, string> = {};

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = route.respond();
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        sessionHeaders = { ...headers };
        for (const [key, value] of Object.entries(sessionHeaders)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Do not run code between createServerClient and getClaims: getClaims
  // validates the token and refreshes it when it has expired.
  const { data } = await supabase.auth.getClaims();
  if (!route.checkAccess) return response;

  const isSignedIn = Boolean(data?.claims);
  const { searchParams } = request.nextUrl;
  const { lang, path } = route;

  if (isSignedIn && matches(path, guestOnlyPaths)) {
    const target = safeRedirectPath(searchParams.get("next"), localizePath(lang, "/"));
    return redirectWithSession(request, response, sessionHeaders, target);
  }

  if (!isSignedIn && isProtectedPath(path)) {
    // The reset page needs the session from a recovery link; other
    // protected pages send visitors to log in and come back.
    const target =
      path === "/reset-password"
        ? `${localizePath(lang, "/forgot-password")}?error=session_expired`
        : `${localizePath(lang, "/login")}?next=${encodeURIComponent(route.publicPath)}`;
    return redirectWithSession(request, response, sessionHeaders, target);
  }

  return response;
}

function redirectWithSession(
  request: NextRequest,
  source: NextResponse,
  headers: Record<string, string>,
  target: string,
) {
  const redirect = NextResponse.redirect(new URL(target, request.url));
  for (const cookie of source.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  for (const [key, value] of Object.entries(headers)) {
    redirect.headers.set(key, value);
  }
  return redirect;
}
