# Launch security decisions

## Headers and CSP

All routes receive `X-Content-Type-Options: nosniff`, a strict cross-origin
referrer policy, a restrictive permissions policy, `X-Frame-Options: DENY`,
and a CSP that denies framing, plugins, and untrusted default sources. HSTS is
sent only in production and covers subdomains for two years.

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
