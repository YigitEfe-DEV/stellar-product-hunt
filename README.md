# Stellar Product Hunt

A community-driven home for the people building a more open financial system on Stellar. Discover ecosystem projects, meet builders, and share what you are making.

## Product vision

Stellar Product Hunt helps the Stellar community find useful projects and helps builders reach the people who can use and support their work. Anyone can register. Stellar Ambassador verification is a separate application and manual administrator review process.

## Features

- Discover Stellar ecosystem projects by category and popularity
- Search the project directory and switch between trending and newest
- Ranked project directory with Featured shelf, Trending (7-day momentum + live votes), Most upvoted, Newest, and A–Z sorting, plus category filters and search kept in the URL
- Editorial project pages at `/projects/<slug>` (logo, cover, story, status, Stellar technologies, links, team)
- A submission form at `/submit` with validation, slug suggestion, image previews, and Supabase publishing (falls back to local preview when Supabase is not configured)
- Owner-managed project editing and deletion at `/projects/<slug>/edit` with logo and cover image uploads in Supabase Storage (`project-media`)
- Persistent authenticated upvotes (`project_votes` + `vote_count` trigger) with optimistic UI and live counts for submitted projects (seed listings fall back to browser-session toggles)
- Project discussions (`project_comments`) on `/projects/<slug>` with sanitized plain-text comments, builder profile links, Maker badges, and author deletion
- Stellar Ambassador verification workflow at `/ambassador` (manual admin review, applicant status history, and verified badge shown on `/u/<username>` and comments only after approval)
- Builder profiles at `/u/<username>` showing published projects, plus an edit page
- Accounts: email and password sign-up with email confirmation, GitHub sign-in, password reset, persistent sessions and an account menu
- Responsive, dark-first interface using the Stellar Product Hunt palette
- Restricted administrator dashboard at `/admin` for ambassador application review, project featuring/deletion, comment moderation, and ambassador badge management

## Stack

- Next.js App Router and React
- TypeScript
- Tailwind CSS 4
- Supabase PostgreSQL, Auth, and Storage (`@supabase/ssr`, Row Level Security, Storage policies, and admin RPCs)
- Supabase Auth: email/password and GitHub OAuth

## Launch

- [Environment checklist](docs/launch/env-checklist.md)
- [Runbook](docs/launch/runbook.md)
- [Policy gaps](docs/launch/policy-gaps.md)

## Getting started

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without Supabase credentials the site still runs using curated seed listings, while auth, submissions, comments, ambassador applications, and admin tools show a "not configured" message.

## Environment variables

See `.env.example`. Never commit `.env.local` or production secrets.

| Variable | Exposure | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Browser, server, public-cached, and proxy clients; CSP origin |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Browser, server, public-cached, and proxy clients |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Unused (admin moderation uses user sessions + RLS/RPCs); leave unset |
| `SITE_URL` | Server only | Canonical origin for metadata, sitemap and robots. Without it (or Vercel's production URL) the site is `noindex` |

## Supabase clients

- `src/lib/supabase/client.ts`: `createClient()` for Client Components (`createBrowserClient`).
- `src/lib/supabase/server.ts`: async `createClient()` for Server Components, Server Functions and Route Handlers (`createServerClient` with Next.js cookies). Marked `server-only`.
- `src/lib/supabase/public.ts`: `createPublicClient()` for cookie-less public reads inside Next.js `'use cache'` scopes and sitemap generation. Marked `server-only`.
- `src/lib/supabase/env.ts`: reads and checks the public environment variables.

All Supabase clients use the anon key, so row level security always applies. The service role key must never reach the browser.

## Authentication

| Route | Purpose |
| --- | --- |
| `/signup` | Email and password registration, or GitHub |
| `/login` | Email and password login, or GitHub. Offers to resend the confirmation email for unconfirmed accounts |
| `/forgot-password` | Sends a password reset email |
| `/reset-password` | Sets a new password. Needs the session from the reset link |
| `/auth/callback` | Route handler for OAuth, email confirmation and recovery links (`code` or `token_hash`) |

- Forms post to Server Actions in `src/lib/auth/actions.ts`. Validation runs on the server; inputs also use native browser validation.
- `src/proxy.ts` (Next.js 16 Proxy, formerly Middleware) calls `updateSession` in `src/lib/supabase/proxy.ts` on every request. It refreshes the session with `supabase.auth.getClaims()` and writes the auth cookies back.
- The proxy sends signed-in users away from `/login`, `/signup` and `/forgot-password`, and sends visitors without a session from `/reset-password` to `/forgot-password`.
- The header reads the user with `getCurrentUser()` (`src/lib/auth/user.ts`) inside `<Suspense>`, so the rest of each page is still prerendered.
- `?next=` is accepted only as a relative path on this site.

## Supabase setup

Do these steps once per Supabase project. Nothing here is stored in the repository.

1. Create a project at [supabase.com](https://supabase.com). Copy the project URL and anon key from **Project Settings > API** into `.env.local`.
2. **Authentication > URL Configuration**
   - Site URL: `http://localhost:3000` (your production URL when you deploy).
   - Redirect URLs: add `http://localhost:3000/**` and your production URL with `/**`.
3. **Authentication > Sign In / Providers > Email**: keep email sign-up enabled. Keep **Confirm email** on to require confirmation. With it off, new users are signed in straight away.
4. **GitHub OAuth**
   - On GitHub: **Settings > Developer settings > OAuth Apps > New OAuth App**. Set the authorization callback URL to `https://<project-ref>.supabase.co/auth/v1/callback`.
   - In Supabase: **Authentication > Sign In / Providers > GitHub**. Enable it and paste the GitHub client ID and client secret.
5. Optional, for links opened on another device or browser: by default, confirmation and reset links use PKCE and must be opened in the browser that requested them. To allow any browser, edit **Authentication > Email Templates**:
   - Confirm signup: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/`
   - Reset password: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery`
6. The default Supabase email sender is rate-limited and meant for testing. Configure custom SMTP before launch.
7. **Apply the database migrations** in `supabase/migrations/`, in file-name order. Either paste each file into **SQL Editor** and run it, or link the project and push with the Supabase CLI:

   ```bash
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

   After any schema change, regenerate the types:

   ```bash
   npx supabase gen types typescript --project-id <project-ref> > src/lib/supabase/database.types.ts
   ```

`NEXT_PUBLIC_` variables are inlined at build time. Set them in your hosting provider before building.

## Profiles

Every account gets a row in `public.profiles` from the `on_auth_user_created` trigger. It is created on sign-up, and the migration backfills existing users.

- **Username:** taken from the GitHub login or the email name. Characters outside the allowed set become `-`. A numeric suffix is added if the name is taken or reserved.
- **GitHub sign-ups** also get their display name, avatar and GitHub link.

| Route | Purpose |
| --- | --- |
| `/u/<username>` | Public profile: name, bio, links, join date, and published projects |
| `/settings/profile` | Edit username, display name, bio, website and GitHub link (signed-in only) |

Security is enforced in the database, not only in the UI:

- **RLS:** anyone (`anon`, `authenticated`) can read profiles. A signed-in user can update only the row whose `id` equals `auth.uid()`.
- **Column grants:** API roles keep only `SELECT`, plus `UPDATE` on `username`, `display_name`, `bio`, `website_url` and `github_url` for `authenticated`. `id`, `avatar_url`, `role`, `is_ambassador`, `created_at` and `updated_at` cannot be written through the API. No API role can insert or delete profiles: rows come from the trigger and are removed with the auth user (`on delete cascade`).
- **Constraints:** username format (3–30 characters, lowercase `a-z 0-9 - _`), a reserved-name list, a unique index, length limits, and URL formats. The same rules are in `src/lib/profiles/validation.ts` for clear form errors.
- **Internal functions:** the helper functions live in the non-exposed `private` schema with `EXECUTE` revoked from API roles. The exception is the pure reserved-name check, which the username constraint needs.
- **Not indexed:** profile pages are `noindex` until members can choose whether to be listed.

## Ambassador verification & admin dashboard

| Route | Purpose |
| --- | --- |
| `/ambassador` | Manual Stellar Ambassador application form and applicant review status |
| `/admin` | Restricted administrator dashboard (`profiles.role = 'admin'`) for reviewing ambassador applications, featuring/deleting projects, moderating comments, and managing ambassador badges |

Promote the first administrator directly in the Supabase **SQL Editor** (neither `profiles.role` nor `profiles.is_ambassador` is writable through the public API):

```sql
update public.profiles
set role = 'admin'
where username = '<your-username>';
```

## Brand palette

| Token | Hex |
| --- | --- |
| Primary | `#222831` |
| Secondary | `#393E46` |
| Accent | `#FFD369` |
| Light | `#EEEEEE` |

## Stellar brand

The official Stellar logo (`public/brand/stellar-logo-white.png`, from the Stellar press kit) is used unaltered in a small "Built on Stellar" link, kept apart from and smaller than the product wordmark, following the [Stellar brand policy](https://stellar.org/brand-policy). The footer carries the disclaimer: "This is an independent project, not affiliated with, sponsored or endorsed by the Stellar Development Foundation." "Stellar" describes the ecosystem only. The working name "Stellar / Hunt" is temporary: using "Stellar" in a product name needs written permission from the Stellar Development Foundation, so the product will move to a neutral name (working direction: "Orbit"). The name is set in `src/lib/brand.ts`; the wordmark in `BrandLink` and the Open Graph image are updated by hand.

Seed project logos and covers come from each project's official website; sources are listed in `public/projects/SOURCES.md`.

## Project structure

```text
src/
  app/
    [lang]/
      (auth)/               /login, /signup, /forgot-password, /reset-password
      admin/                Restricted /admin moderation dashboard + loading skeleton
      ambassador/           /ambassador application form and status + loading skeleton
      discover/             /discover searchable directory + loading skeleton
      projects/[slug]/      Project showcase, discussion, and owner /edit route
      settings/profile/     Profile editing + loading skeleton
      submit/               Project submission form with Storage uploads + preview
      u/[username]/         Public builder profile with Ambassador badge & projects
    api/health/             Dynamic health check endpoint
    auth/callback/          OAuth, email confirmation, and recovery handler
    globals.css             Brand palette tokens and responsive styles
    robots.ts / sitemap.ts  Localized SEO crawl rules and dynamic sitemap
  proxy.ts                  Locale negotiation, session refresh, and protected route redirects
  components/
    admin/                  AdminDashboardClient (applications, projects, comments, members)
    ambassador/             AmbassadorApplicationClient, AmbassadorBadge
    auth/                   Auth shell, forms, and FormMessage live alerts
    brand/                  "Built on Stellar" lockup and independence disclaimer
    comments/               ProjectCommentsSection and ProjectCommentsClient
    home/                   Homepage sections: Hero, FeaturedProjects, SubmitProjectCta
    layout/                 Header, Footer, MobileMenu, AccountMenu, HeaderAuth
    projects/               ProjectDiscovery, ProjectFilters, ProjectList, ProjectCard,
                            ProjectShowcase, UpvoteButton, VoteHydratorServer
    submit/                 SubmissionForm and live preview
    ui/                     Icon, StatusBadge, ProjectMark
  lib/
    admin/                  Admin-only queries and moderation Server Actions
    ambassador/             Ambassador application queries, validation, and Server Actions
    auth/                   Auth Server Actions, getCurrentUser, redirect validation
    comments/               Cached project comment queries, validation, and Server Actions
    profiles/               Profile queries, validation, and update Server Action
    projects/               Catalog, seed listings, Supabase repository, discovery, and CRUD actions
    supabase/               Browser, server, public-cached, and proxy Supabase clients + DB types
    votes/                  Idempotent voting Server Action and reactive optimistic client store
supabase/migrations/        Ordered SQL migrations (7 files, 20261220120000 -> 20261220180000)
docs/                       Roadmap, UX audit, security decisions, and launch runbooks
```

## Design, SEO & Launch

- **Design:** See [docs/UX_AUDIT.md](docs/UX_AUDIT.md) for the UI/UX audit and design decisions. The four brand colors are fixed; every other color in `src/app/globals.css` is a derived token.
- **SEO:** Localized metadata and Open Graph from `src/app/[lang]/layout.tsx`, `robots.ts`, `sitemap.ts`, generated Open Graph images, and `WebSite` JSON-LD on the home page. Auth, settings, profile, edit, admin, and seed project pages are `noindex`.
- **Launch & operations:**
  - [docs/launch/runbook.md](docs/launch/runbook.md) — migration order, admin bootstrap SQL, Vercel deploy/rollback, and production smoke tests
  - [docs/launch/env-checklist.md](docs/launch/env-checklist.md) — verified environment variables
  - [docs/launch-security.md](docs/launch-security.md) — CSP, security headers, RLS, storage, and admin authorization boundaries
  - [docs/launch/policy-gaps.md](docs/launch/policy-gaps.md) — pre-launch legal and policy inventory

## Roadmap

See [docs/MVP_ROADMAP.md](docs/MVP_ROADMAP.md) for all ten completed MVP phases.

