import type { NextConfig } from "next";

// HTTPS-only headers apply to real deployments, not to `next start` on
// http://localhost: HSTS would stick to localhost in the browser, and
// upgrade-insecure-requests would break plain-HTTP local runs. headers() is
// read at build time, so this follows the build environment.
const httpsDeployment =
  process.env.NODE_ENV === "production" &&
  (process.env.VERCEL === "1" || (process.env.SITE_URL ?? "").startsWith("https://"));

const configuredSupabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
  : null;
const supabaseHttpsOrigin = configuredSupabaseOrigin ?? "https://*.supabase.co";
const supabaseWsOrigin = configuredSupabaseOrigin
  ? supabaseHttpsOrigin.replace(/^https:/, "wss:").replace(/^http:/, "ws:")
  : "wss://*.supabase.co";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The root layout is under app/[lang]; app/global-not-found.tsx renders
    // the 404 document for unknown URLs (see the not-found docs).
    globalNotFound: true,
    // Project submissions can carry a 1 MB logo and a 4 MB cover image.
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "X-Frame-Options", value: "DENY" },
      {
        key: "Content-Security-Policy",
        value: [
          "default-src 'self'",
          "base-uri 'self'",
          "object-src 'none'",
          "frame-ancestors 'none'",
          `form-action 'self' ${supabaseHttpsOrigin} https://github.com`,
          `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https:",
          "font-src 'self' data:",
          `connect-src 'self' ${supabaseHttpsOrigin} ${supabaseWsOrigin}`,
          "worker-src 'self' blob:",
          ...(httpsDeployment ? ["upgrade-insecure-requests"] : []),
        ].join("; "),
      },
      ...(httpsDeployment
        ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
        : []),
    ];

    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
