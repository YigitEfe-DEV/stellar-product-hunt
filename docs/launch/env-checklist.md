# Launch environment checklist

Names below were checked against `process.env` references in `src/`. Examples show format only and contain no credentials.

| Name | Scope | Required? | Used by | Example format | If missing |
| --- | --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (inlined at build) | For Supabase auth; optional for the current no-Supabase app | `src/lib/supabase/env.ts`, browser/server/proxy clients; CSP origin in `next.config.ts` | `https://<project-ref>.supabase.co` | Supabase is treated as unconfigured; auth actions cannot run. CSP falls back to the Supabase wildcard. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (inlined at build) | For Supabase auth; optional for the current no-Supabase app | `src/lib/supabase/env.ts`, browser/server/proxy clients | `<public-anon-key>` | Supabase is treated as unconfigured; auth actions cannot run. |
| `SITE_URL` | Server/build configuration | Recommended for production canonical URL; optional if Vercel production URL is available | `src/lib/site.ts`; production HTTPS decision in `next.config.ts` | `https://<production-host>` | Site URL falls back to `VERCEL_PROJECT_PRODUCTION_URL`, or localhost; with neither, metadata is marked noindex. HTTPS-specific headers may not be selected outside Vercel. |
| `VERCEL_PROJECT_PRODUCTION_URL` | Server/platform supplied | Optional | `src/lib/site.ts` canonical origin fallback | `<project>.vercel.app` | No Vercel-derived canonical origin; absent `SITE_URL`, the app uses localhost and is non-indexable. |
| `VERCEL` | Server/platform supplied | Optional outside Vercel | `next.config.ts` enables production HTTPS headers when set to `1` | `1` | HSTS and `upgrade-insecure-requests` depend on `SITE_URL` being HTTPS instead. |
| `NODE_ENV` | Server/build runtime | Platform supplied | `next.config.ts` selects production headers and CSP script policy | `production` | Production-specific header behavior is not selected. |

`SUPABASE_SERVICE_ROLE_KEY` appears in `.env.example` as a reserved server-only value but is not read by current source code. Do not configure it until a server-side feature explicitly requires it. `NEXT_PUBLIC_` values must be present before the production build because Next.js inlines them.
