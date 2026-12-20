import { NextResponse, type NextRequest } from "next/server";
import {
  defaultLocale,
  hasLocale,
  LOCALE_COOKIE,
  localizePath,
  matchAcceptLanguage,
  type Locale,
} from "@/i18n/config";
import { knownProjectSlugs } from "@/lib/projects/known-slugs";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { updateSession } from "@/lib/supabase/proxy";

// The directory moved from / to /discover. Shared links with discovery
// filters (/?category=defi&q=..., /tr?category=defi) keep working.
const discoveryParams = ["category", "q", "sort"];

// Unprefixed paths that are not pages: never rewritten into /en.
const passthroughPrefixes = ["/auth/", "/_next/", "/api/"];

// Locale routing. Pages live under app/[lang]; public URLs are:
//   /discover      English (rewritten internally to /en/discover)
//   /tr/discover   Turkish (served as is)
//   /en/discover   308 to /discover, so English has one URL
// An unprefixed GET is redirected to /tr/... when the NEXT_LOCALE cookie is
// "tr", or, without a cookie, when Accept-Language prefers Turkish.
// Every branch runs updateSession, so refreshed Supabase cookies are kept on
// rewrites and redirects alike.
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/api/health") return NextResponse.next();
  const [, first = ""] = pathname.split("/");

  // /en/... -> unprefixed English URL.
  if (first === defaultLocale) {
    const target = request.nextUrl.clone();
    target.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return redirect(request, target, 308);
  }

  // Locale-prefixed request (/tr, /tr/...).
  if (hasLocale(first)) {
    const lang = first;
    const path = pathname.slice(lang.length + 1) || "/";
    if (path === "/" && discoveryParams.some((key) => searchParams.has(key))) {
      return redirectToDiscover(request, lang);
    }
    if (isUnknownProject(path) || isUnknownProfile(path)) return notFound(request, lang, path);
    return withSession(request, lang, path, () => NextResponse.next({ request }));
  }

  if (passthroughPrefixes.some((prefix) => pathname.startsWith(prefix))) {
    return withSession(request, defaultLocale, pathname, () => NextResponse.next({ request }));
  }

  // Unprefixed request: English unless the visitor prefers Turkish.
  const preferred = preferredLocale(request);
  const hasDiscoveryParams =
    pathname === "/" && discoveryParams.some((key) => searchParams.has(key));

  if (preferred !== defaultLocale) {
    if (hasDiscoveryParams) return redirectToDiscover(request, preferred);
    const target = request.nextUrl.clone();
    target.pathname = localizePath(preferred, pathname);
    // Temporary: the answer depends on the visitor, not on the URL.
    return redirect(request, target, 307, { vary: true });
  }

  if (hasDiscoveryParams) return redirectToDiscover(request, defaultLocale);
  if (isUnknownProject(pathname) || isUnknownProfile(pathname)) {
    return notFound(request, defaultLocale, pathname);
  }

  const internal = request.nextUrl.clone();
  internal.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return withSession(request, defaultLocale, pathname, () =>
    NextResponse.rewrite(internal, { request }),
  );
}

// Explicit choice (cookie) first, then the browser languages. Only GET and
// HEAD page loads are redirected: Server Action POSTs stay on their URL.
function preferredLocale(request: NextRequest): Locale {
  if (request.method !== "GET" && request.method !== "HEAD") return defaultLocale;
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  if (hasLocale(cookie)) return cookie;
  return matchAcceptLanguage(request.headers.get("accept-language")) ?? defaultLocale;
}

function withSession(
  request: NextRequest,
  lang: Locale,
  path: string,
  respond: () => NextResponse,
) {
  return updateSession(request, {
    lang,
    path,
    publicPath: request.nextUrl.pathname,
    respond,
    checkAccess: true,
  });
}

// /projects/<slug> for a slug that does not exist, when the proxy can tell,
// or /projects/<slug>/edit when no database-backed projects can exist.
function isUnknownProject(path: string) {
  if (/^\/projects\/[^/]+\/edit\/?$/.test(path)) return !isSupabaseConfigured();
  const match = /^\/projects\/([^/]+)\/?$/.exec(path);
  if (!match) return false;
  const slugs = knownProjectSlugs();
  if (slugs === null) return false;
  try {
    return !slugs.has(decodeURIComponent(match[1]));
  } catch {
    return true; // malformed escape: no project can have this slug
  }
}

// /u/<username> when no profile can exist: without Supabase there are no
// profiles. With Supabase the page looks the profile up and an unknown name
// renders the not-found page with a 200 and noindex (to be revisited in SP-1).
function isUnknownProfile(path: string) {
  return /^\/u\/[^/]+\/?$/.test(path) && !isSupabaseConfigured();
}

// Rewrite to a path no route matches, so the localized not-found page
// renders with a 404 status instead of a streamed 200.
function notFound(request: NextRequest, lang: Locale, path: string) {
  const internal = request.nextUrl.clone();
  internal.pathname = `/${lang}/_not-found`;
  return withSession(request, lang, path, () => NextResponse.rewrite(internal, { request }));
}

function redirectToDiscover(request: NextRequest, lang: Locale) {
  const target = request.nextUrl.clone();
  target.pathname = localizePath(lang, "/discover");
  return redirect(request, target, 308);
}

function redirect(
  request: NextRequest,
  target: URL,
  status: 307 | 308,
  { vary = false }: { vary?: boolean } = {},
) {
  return updateSession(request, {
    lang: defaultLocale,
    path: target.pathname,
    publicPath: target.pathname,
    respond: () => {
      const response = NextResponse.redirect(target, status);
      if (vary) response.headers.set("Vary", "Cookie, Accept-Language");
      return response;
    },
    checkAccess: false,
  });
}

export const config = {
  // Skip static files, images and metadata routes (including the per-locale
  // Open Graph images under /en and /tr); run on every page, route handler
  // and Server Action.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|opengraph-image|twitter-image|(?:en|tr)/opengraph-image|(?:en|tr)/twitter-image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
