# Launch environment checklist

Every environment variable below was checked against `process.env` references in `src/` and `next.config.ts`. Examples show format only and contain no credentials.

| Name | Scope | Required? | Used by | Example format | If missing |
| --- | --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (inlined at build) | Required for auth, profiles, project submissions, `project-media` uploads, persistent voting, comments, ambassador verification, and admin moderation | `src/lib/supabase/env.ts`, browser/server/public/proxy Supabase clients, storage URL validation, CSP origin in `next.config.ts` | `https://<project-ref>.supabase.co` | App degrades cleanly to read-only seed listings and browser-session vote toggles; auth/database actions report unavailable. CSP falls back to `https://*.supabase.co`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (inlined at build) | Required alongside `NEXT_PUBLIC_SUPABASE_URL` | `src/lib/supabase/env.ts`, browser/server/public/proxy Supabase clients | `<public-anon-key>` | Treated as unconfigured; auth, persistence, and admin routes are disabled. |
| `SITE_URL` | Server/build configuration | Recommended for production canonical URL; optional if Vercel production URL matches public domain | `src/lib/site.ts`; production HTTPS header check in `next.config.ts` | `https://<production-host>` | Falls back to `VERCEL_PROJECT_PRODUCTION_URL`, or `http://localhost:3000`; with neither, metadata sets `noindex` and `robots.txt` disallows crawling. |
| `VERCEL_PROJECT_PRODUCTION_URL` | Server/platform supplied | Optional | `src/lib/site.ts` canonical origin fallback | `<project>.vercel.app` | Absent `SITE_URL`, the app falls back to localhost and stays non-indexable. |
| `VERCEL` | Server/platform supplied | Optional outside Vercel | `next.config.ts` enables HSTS and `upgrade-insecure-requests` when `1` | `1` | Production HTTPS headers depend on `SITE_URL` starting with `https://`. |
| `NODE_ENV` | Server/build runtime | Platform supplied | `next.config.ts` selects production security headers and CSP `script-src` policy | `production` | Production header hardening is not enabled. |

## Unused secrets

`SUPABASE_SERVICE_ROLE_KEY` is listed in `.env.example` as a reserved server-only slot and is **not read anywhere in the codebase**. Administrator moderation runs through authenticated sessions enforced by `private.is_admin()` RLS policies and `security definer` RPCs. Keep `SUPABASE_SERVICE_ROLE_KEY` unset in production until a server-side job explicitly requires it.

`NEXT_PUBLIC_` variables are inlined into client bundles during `next build`; configure them in your hosting provider before building.
