# Launch security decisions

## Headers and CSP

All routes receive `X-Content-Type-Options: nosniff`, a strict cross-origin
referrer policy, a restrictive permissions policy, `X-Frame-Options: DENY`,
and a CSP that denies framing, plugins, and untrusted default sources. HSTS (two
years, subdomains included) and the CSP `upgrade-insecure-requests` directive
are sent only when the build runs on Vercel or with an `https://` `SITE_URL`,
so a local `next start` over plain HTTP is not pinned to HTTPS.

The CSP is static because this app uses Next.js 16 Cache Components and PPR.
The installed Next.js CSP guide says nonce-based CSP requires dynamic rendering
and is incompatible with PPR. The static policy allows inline scripts and
styles because the app's prerendered Next.js shell and current UI need them;
it does not allow `unsafe-eval`. API connections are limited to same-origin and
Supabase HTTPS/WSS hosts. Revisit the inline allowances if the app moves to
hash-based CSP or a rendering model that supports per-request nonces.

## Input and redirect review

- `safeRedirectPath` accepts only same-site paths beginning with one slash and
  rejects protocol-relative and backslash-prefixed values. Auth callbacks and
  form actions use it for `next` destinations.
- Locale routing constructs destinations from known locale values and the
  current pathname; language preference redirects vary on cookie and
  `Accept-Language`.
- Submission links are parsed as URLs and restricted to HTTP(S) with a dotted
  hostname. GitHub links are additionally restricted to github.com.
- User and project copy is rendered through React text/attribute escaping. The
  home page JSON-LD escapes `<` before inserting serialized data in a script
  element.
- `/api/health` reports process-level availability only and performs no DB or
  Supabase request.

## Indexing and canonical URLs

`SITE_URL` sets the canonical origin. If it is absent, the production
`VERCEL_PROJECT_PRODUCTION_URL` is used with HTTPS. If both are absent, metadata
uses a localhost fallback and the whole site is marked `noindex`; this prevents
local and preview builds from entering search results. Set `SITE_URL` to the
public production origin when deploying outside Vercel or when that fallback
does not match the public domain.

English and Turkish pages emit canonical URLs and `en`, `tr`, and `x-default`
alternates. Seed project detail pages are `noindex,follow` because they contain
short directory seed content awaiting team-submitted details. They are omitted
from the sitemap, while the searchable home and discovery pages remain listed.
This keeps seed pages out of search results without blocking crawlers from
following their links.
