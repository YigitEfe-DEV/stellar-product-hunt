# Stellar Product Hunt MVP Roadmap

## 1. Project Foundation
**Status:** Complete. Shared layout and components, palette tokens, Supabase browser and server clients.

**Tasks:** Set up the public repository and Next.js App Router with TypeScript; establish a scalable `src/app`, `src/components`, `src/lib`, and `docs` structure; install stable framework and styling dependencies; define the four brand colors as design tokens; build a responsive shared site shell and initial discovery experience.

**Deliverables:** Running Next.js application, documented setup, responsive dark-first landing page, brand token system, and repository conventions.

## 2. Authentication
**Status:** Implemented. Email/password, GitHub OAuth, confirmation, password recovery, session-refresh proxy and header account menu. Needs Supabase project configuration (see README) before it works end to end.

**Tasks:** Add the session-refresh proxy; configure GitHub OAuth and email/password auth; build registration, login, logout, and callback routes; protect authenticated actions and handle session refresh.

**Deliverables:** Working email and GitHub sign-in flows, auth UI, secure session handling, and documented provider setup.

## 3. User Profiles
**Status:** Implemented, except avatar uploads (avatars come from GitHub; others show initials). Migration `supabase/migrations/20261220120000_create_profiles.sql` must be applied to the Supabase project.

**Tasks:** Create profile schema linked to Supabase Auth and generate typed database definitions for the Supabase clients; build profile creation and editing; support avatar uploads, bios, and validated social links; add public profile pages.

**Deliverables:** Editable developer profiles with stored avatars and shareable profile pages.

## 4. Project Showcase
**Status:** Implemented. Migration `supabase/migrations/20261220140000_create_projects.sql` defines `public.projects`, validation constraints, RLS, column-level grants, and the `project-media` Storage bucket policies. `src/lib/projects/repository.ts` merges Supabase-backed submitted projects with seed listings (falling back cleanly to seed listings when Supabase is not configured). Signed-in builders can preview, publish, edit, and delete projects with logo/cover uploads via `/submit` and `/projects/<slug>/edit`; published projects also appear on `/u/<username>` and in `sitemap.xml`.

**Tasks:** Define project schema and ownership rules; implement project submission and editing forms; support cover image upload and description, category, GitHub, and demo URL fields; add project detail pages.

**Deliverables:** Owner-managed project listings and detailed project pages with media and outbound links.

## 5. Project Discovery
**Status:** Implemented. `src/lib/projects/discovery.ts` and `src/components/projects/ProjectDiscovery.tsx` provide Featured (`FeaturedProjects`), Trending (7-day momentum + live votes with age decay), Most upvoted, Newest, and A–Z views, category chips, localized search, URL-synced filters, empty states, and route loading skeletons (`discover/loading.tsx`, `projects/[slug]/loading.tsx`).

**Tasks:** Query featured, trending, and newest projects; add categories, search, and filtering; create responsive listing and detail navigation; provide empty and loading states.

**Deliverables:** Searchable discovery feed with featured, trending, newest, and category views.

## 6. Voting System
**Status:** Implemented. Migration `supabase/migrations/20261220150000_create_votes.sql` adds `public.project_votes` with composite PK `(project_id, user_id)`, trigger-maintained `public.projects.vote_count`, privacy-preserving RLS, and the `public.get_recent_vote_counts(window_days)` RPC for trending momentum. Authenticated voting runs via `src/lib/votes/actions.ts` with optimistic updates in `src/lib/votes/client.ts` and server hydration in `VoteHydratorServer` (seed listings and unconfigured environments degrade cleanly to browser-session toggles).

**Tasks:** Add unique user/project vote records and database constraints; implement authenticated vote and unvote actions; show live vote counts; define trending ranking inputs.

**Deliverables:** One upvote per user per project with reliable counts and ranking.

## 7. Community Interaction
**Status:** Implemented. Migration `supabase/migrations/20261220160000_create_comments.sql` adds `public.project_comments` tied to `projects` and `profiles` with length/control-char checks, RLS, and column-level grants. `src/lib/comments/` and `src/components/comments/` provide cached public discussions, plain-text sanitized Server Actions (`createComment`, `deleteComment`), builder profile links (`/u/<username>`), and Maker badges on `/projects/<slug>`.

**Tasks:** Add project comments tied to authenticated profiles; implement comment creation and display; add basic profile links and interaction affordances; validate and sanitize submitted content.

**Deliverables:** Project discussions and builder identity links.

## 8. Ambassador Verification
**Status:** Implemented. Migration `supabase/migrations/20261220170000_create_ambassador_verification.sql` adds non-user-writable `profiles.role` and `profiles.is_ambassador`, `private.is_admin()`, and `public.ambassador_applications` with partial unique pending-application constraint, admin-only review RLS, and audit/badge-grant triggers. Builders can apply and check status at `/ambassador`; the verified Stellar Ambassador badge appears on `/u/<username>` and comments only after administrator approval.

**Tasks:** Define ambassador application data and status workflow; build application form and applicant status view; restrict decisions to administrators; display a special badge only after approval.

**Deliverables:** Separate manual ambassador review workflow and verified profile badge.

## 9. Admin Dashboard
**Status:** Implemented. Migration `supabase/migrations/20261220180000_admin_moderation.sql` adds administrator RLS delete policies on `projects`, `project_comments`, and `storage.objects` (`project-media`) plus admin-guarded RPCs (`admin_set_project_featured`, `admin_set_ambassador_status`) while keeping privileged columns withheld from direct table `UPDATE` grants. Restricted `/admin` route (`src/app/[lang]/admin/page.tsx`) verifies `profiles.role = 'admin'` on the server and provides tabbed moderation queues for ambassador applications (approve/reject with audit trail and reviewer notes), project featuring/deletion, comment moderation, and member ambassador badge management.

**Tasks:** Define administrator authorization; build user and project moderation views; support comment moderation; review, approve, or reject ambassador applications with audit-friendly status updates.

**Deliverables:** Restricted admin tools for user, project, comment, and ambassador application management.

## 10. MVP Polish & Launch
**Status:** Implemented. Added accessible route-level loading skeletons across all dynamic routes (`discover`, `projects/[slug]`, `projects/[slug]/edit`, `submit`, `u/[username]`, `settings/profile`, `ambassador`, `admin`) with localized screen-reader status labels, included `/ambassador` in `sitemap.xml`, verified `noindex` coverage on every private/auth/admin/seed route, verified all `process.env` references and unused service-role guidance in `.env.example`, and updated all launch runbooks (`docs/launch/runbook.md`, `docs/launch/env-checklist.md`, `docs/launch/policy-gaps.md`, `docs/launch-security.md`, `README.md`) with the complete 7-migration sequence, Storage policy checks, admin bootstrap SQL, and production smoke-test checklist.

**Tasks:** Refine desktop and mobile layouts; complete loading, empty, and error states; review accessibility and form validation; configure production environment variables, deployment, storage policies, and operational documentation.

**Deliverables:** Responsive production release with documented deployment, environment configuration, and launch readiness.
