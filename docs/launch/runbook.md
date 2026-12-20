# Launch runbook

Production deployment, migration, administrator bootstrap, rollback, and smoke-test checklist for Stellar Product Hunt. Items marked **(live env)** require access to the production Supabase project and hosting provider (Vercel).

## Pre-deploy checks

- Confirm the release commit on `main` passes `npx next typegen && npx tsc --noEmit && npx eslint . && rm -rf .next && npm run build`.
- Review the security boundary notes in `docs/launch-security.md` and environment requirements in `docs/launch/env-checklist.md`.
- Configure `SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the hosting project **before building** (`NEXT_PUBLIC_` variables are inlined at build time). Leave `SUPABASE_SERVICE_ROLE_KEY` unset. **(live env)**
- Confirm Supabase **Authentication > URL Configuration**: Site URL set to production origin; Redirect URLs include `https://<production-host>/**`. **(live env)**
- Confirm GitHub OAuth callback (`https://<project-ref>.supabase.co/auth/v1/callback`), email confirmation/reset templates, and custom SMTP sender. **(live env)**
- Verify the `project-media` Storage bucket exists (public read, 4 MB file size limit, `image/png`, `image/jpeg`, `image/webp` allowed MIME types) after applying migration `20261220140000_create_projects.sql`. **(live env)**

## Supabase migration order

Apply every file in `supabase/migrations/` in filename order (via `npx supabase db push` or the Supabase **SQL Editor**) **(live env)**:

1. `supabase/migrations/20261220120000_create_profiles.sql` — `public.profiles`, signup trigger, column grants, validation constraints, RLS.
2. `supabase/migrations/20261220130000_reserve_orbit_username.sql` — reserves `orbit` in username checks.
3. `supabase/migrations/20261220140000_create_projects.sql` — `public.projects`, validation helpers, RLS, column grants, `project-media` Storage bucket and folder-scoped object policies.
4. `supabase/migrations/20261220150000_create_votes.sql` — `public.project_votes`, `projects.vote_count` trigger, privacy-preserving RLS, and `get_recent_vote_counts(window_days)` RPC.
5. `supabase/migrations/20261220160000_create_comments.sql` — `public.project_comments`, plain-text length/control-char CHECK constraints, RLS, column grants.
6. `supabase/migrations/20261220170000_create_ambassador_verification.sql` — `profiles.role`, `profiles.is_ambassador`, `private.is_admin()`, `public.ambassador_applications`, unique pending constraint, review audit trigger, and automatic badge-grant trigger.
7. `supabase/migrations/20261220180000_admin_moderation.sql` — admin RLS delete policies on `projects`, `project_comments`, and `storage.objects` (`project-media`), moderation indexes, and admin-guarded RPCs (`admin_set_project_featured`, `admin_set_ambassador_status`).

## Admin bootstrap

Neither `profiles.role` nor `profiles.is_ambassador` is writable through the public API. After the initial administrator signs up and creates their profile, promote them directly in the Supabase **SQL Editor** **(live env)**:

```sql
update public.profiles
set role = 'admin'
where username = '<your-username>';
```

Verify the promoted user sees the **Admin dashboard** link in the account menu and can open `/admin` (`/tr/admin`), while a normal member receives the restricted access screen and cannot execute `admin_set_project_featured` or `admin_set_ambassador_status`.

## Deploy (Vercel)

1. Configure Production environment variables before triggering the release build **(live env)**.
2. Deploy the release commit from `main` using `npm run build` **(live env)**.
3. Inspect response headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`) and `/api/health` on the preview deployment **(live env)**.
4. Promote to production and run the smoke tests below **(live env)**.

## Rollback

### Application

Promote the previous known-good deployment in Vercel **(live env)** and re-verify `/api/health`, localized routes, and auth flows.

### Database

No destructive down migrations are shipped. Take a point-in-time backup/snapshot before applying schema changes **(live env)**, and handle post-deploy schema defects with reviewed forward migrations or a provider restore.

## Incident response steps

1. Record incident start time, affected routes/users, deployment SHA, and observed symptoms.
2. Check `/api/health`, hosting logs, and Supabase dashboard health/auth logs **(live env)**.
3. If a release introduced the regression, roll back the app deployment immediately **(live env)**.
4. For suspected abuse or data exposure, moderate affected listings/comments via `/admin`, revoke compromised sessions or credentials in Supabase/GitHub, preserve audit logs, and rotate secrets **(live env)**.
5. Verify recovery against the smoke-test list and document root cause and follow-up actions.

## Smoke test list

Run after production promotion **(live env)**:

- **Core & i18n:** `/`, `/discover`, and `/ambassador` resolve in English; `/tr`, `/tr/discover`, and `/tr/ambassador` resolve in Turkish. Language switcher persists `NEXT_LOCALE`.
- **Health & SEO:** `/api/health` returns HTTP 200 with `Cache-Control: no-store`. `/robots.txt` and `/sitemap.xml` match production `SITE_URL`; unknown top-level routes return HTTP 404 (`global-not-found.tsx`), while unknown dynamic `/projects/<slug>` and `/u/<username>` paths render the localized not-found page with `noindex` (streamed HTTP 200 when Supabase is configured).
- **Auth & Profiles:** Email/password and GitHub sign-in, password reset, `/settings/profile` updates, and `/u/<username>` rendering work end to end.
- **Project Showcase & Storage:** Submitting a new project on `/submit` with logo and cover uploads succeeds; editing and deleting on `/projects/<slug>/edit` updates/removes database rows and `project-media` objects cleanly.
- **Discovery & Voting:** Featured shelf, Trending/Top/Newest/A–Z sorts, category filters, search, and signed-in upvote/unvote persist across reloads.
- **Comments:** Posting and deleting own comments on a submitted project updates counts and author profile links (`/u/<username>`) with Maker/Ambassador badges.
- **Ambassador & Admin:** Submitting an application on `/ambassador` appears in `/admin` for an administrator; approving records reviewer audit metadata and grants the verified Stellar Ambassador badge across `/u/<username>`, `/ambassador`, and comments. Project featuring, project deletion, comment deletion, and badge revocation succeed for admins and are blocked for non-admin accounts.
