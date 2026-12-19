# Stellar Product Hunt

A community-driven home for the people building a more open financial system on Stellar. Discover ecosystem projects, meet builders, and share what you are making.

## Product vision

Stellar Product Hunt helps the Stellar community find useful projects and helps builders reach the people who can use and support their work. Anyone can register. Stellar Ambassador verification is a separate application and manual administrator review process.

## Features

- Discover Stellar ecosystem projects by category and popularity
- Search the project directory and switch between trending and newest
- Ranked project list with category filters, search and sort kept in the URL
- Project pages at `/projects/<slug>` and a submission guide at `/submit` (submission opens in Phase 4)
- Upvotes (kept in the browser session until account voting, Phase 6)
- Accounts: email and password sign-up with email confirmation, GitHub sign-in, password reset, persistent sessions and an account menu
- Responsive, dark-first interface using the Stellar Product Hunt palette
- Planned: developer profiles, project publishing, comments, and ambassador verification

## Stack

- Next.js App Router and React
- TypeScript
- Tailwind CSS 4
- Supabase PostgreSQL, Auth, and Storage (`@supabase/ssr` clients ready; features planned)
- Supabase Auth: email/password and GitHub OAuth

## Getting started

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The current discovery page uses sample project data; Without Supabase credentials the site still runs, but login and sign-up show a "not configured" message.

## Environment variables

See `.env.example`. Never commit `.env.local` or production secrets.

| Variable | Exposure | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Browser and server clients |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Browser and server clients |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Not used yet (admin tasks, Phase 9) |
| `SITE_URL` | Server only | Canonical origin for metadata, sitemap and robots. Without it (or Vercel's production URL) the site is `noindex` |

## Supabase clients

- `src/lib/supabase/client.ts`: `createClient()` for Client Components (`createBrowserClient`).
- `src/lib/supabase/server.ts`: async `createClient()` for Server Components, Server Functions and Route Handlers (`createServerClient` with Next.js cookies). Marked `server-only`.
- `src/lib/supabase/env.ts`: reads and checks the public environment variables.

Both clients use the anon key, so row level security always applies. The service role key must never reach the browser.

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

`NEXT_PUBLIC_` variables are inlined at build time. Set them in your hosting provider before building.

## Brand palette

| Token | Hex |
| --- | --- |
| Primary | `#222831` |
| Secondary | `#393E46` |
| Accent | `#FFD369` |
| Light | `#EEEEEE` |

## Project structure

```text
src/
  app/                  Routes, root layout and global styles (palette tokens)
    (auth)/             /login, /signup, /forgot-password, /reset-password
    projects/[slug]/    Project detail page
    submit/             Submission guide (form arrives in Phase 4)
    auth/callback/      OAuth and email link handler
  proxy.ts              Session refresh and auth redirects
  components/
    layout/             Header, Footer, MobileMenu, AccountMenu, HeaderAuth
    auth/               Auth page shell, forms and submit button
    home/               Homepage sections: Hero, SubmitProjectCta
    projects/           ProjectDiscovery, ProjectFilters, ProjectList, ProjectCard, UpvoteButton
    ui/                 Icon, StatusBadge, ProjectMark
  lib/
    types.ts            Shared domain types
    utils.ts            Project filtering and sorting
    sample-projects.ts  Seed listings until projects live in Supabase
    votes.ts            Session upvote store shared by every upvote button
    site.ts             Site name, description and canonical URL
    auth/               Server Actions, current user, error messages, redirect checks
    supabase/           Browser, server and proxy Supabase clients
docs/                   Product roadmap
```

## Design and SEO

See [docs/UX_AUDIT.md](docs/UX_AUDIT.md) for the competitor comparison, the UI/UX audit and the decisions behind the current interface. The four brand colors are fixed; every other color in `src/app/globals.css` is a derived token.

SEO: metadata and Open Graph from `src/app/layout.tsx`, `robots.ts`, `sitemap.ts`, a generated Open Graph image and `WebSite` JSON-LD on the home page. Auth, submit and seed project pages are `noindex`.

## Roadmap

See [docs/MVP_ROADMAP.md](docs/MVP_ROADMAP.md) for the ten implementation phases.
