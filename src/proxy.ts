import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// The directory moved from / to /discover. Shared links with discovery
// filters (/?category=defi&q=...) keep working.
const discoveryParams = ["category", "q", "sort"];

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/" && discoveryParams.some((key) => searchParams.has(key))) {
    const url = request.nextUrl.clone();
    url.pathname = "/discover";
    return NextResponse.redirect(url, 308);
  }
  return updateSession(request);
}

export const config = {
  // Skip static files, images and metadata routes; run on every page,
  // route handler and Server Action.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|opengraph-image|twitter-image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
