# Launch runbook

This is the pre-provider runbook. Items marked **(SP-4, pending)** need production Supabase or provider access and must be completed in SP-4.

## Pre-deploy checks

- Confirm the release commit and review the launch security notes in `docs/launch-security.md`.
- Configure `SITE_URL` and the two public Supabase variables in the hosting project before building **(SP-4, pending)**.
- Confirm Supabase Site URL, `/tr` redirect paths, GitHub OAuth callback, email confirmation/reset URLs, SMTP and Storage settings **(SP-4, pending)**.
- Review outstanding RLS, auth, rate-limit, moderation and audit-log checks; SP-4 treats critical/high findings as blockers **(SP-4, pending)**.
- Create a production build and check preview deployment before promotion **(SP-4, pending)**.

## Supabase migration order

Apply in filename order **(SP-4, pending)**:

1. `supabase/migrations/20261220120000_create_profiles.sql`
2. `supabase/migrations/20261220130000_reserve_orbit_username.sql`

The first creates/backfills profiles, trigger, constraints, grants and RLS. The second reserves `orbit` as a username.

## Deploy (Vercel)

1. Set production environment variables for the Production environment before building **(SP-4, pending)**.
2. Link the release branch/commit to the Vercel project and build using the repository's configured build command **(SP-4, pending)**.
3. Verify the deployment and environment-specific redirects/security headers on the preview URL **(SP-4, pending)**.
4. Promote the reviewed deployment to production, then run the smoke tests below **(SP-4, pending)**.

## Rollback

### App

Use Vercel's prior known-good deployment and promote/rollback to it **(SP-4, pending)**. Recheck health, auth and localized routes after rollback **(SP-4, pending)**.

### Database

No down migrations are provided. Before applying a future schema change, record a recovery plan and backup/restore point **(SP-4, pending)**. Do not assume reverting the app reverses a database migration; use a reviewed forward fix or restore procedure **(SP-4, pending)**.

## Admin bootstrap

**designed in SP-3**. Follow the documented SP-3 procedure; no bootstrap path or backdoor is specified in this pre-SP-4 runbook. Verify authorization and audit logging with the real project **(SP-4, pending)**.

## Incident response steps

1. Triage impact and record time, affected routes/users, deployment and observed symptoms.
2. Check `/api/health`, deployment logs and provider status **(SP-4, pending)**.
3. If a release caused the issue, roll back the app using the procedure above **(SP-4, pending)**.
4. For suspected account/data exposure, restrict affected access through provider controls, preserve relevant logs, rotate affected credentials and follow the organization’s incident process **(SP-4, pending)**.
5. Validate recovery with the smoke tests and record cause, actions and follow-up owners **(SP-4, pending)**.

## Smoke test list

Run on the production deployment after release **(SP-4, pending)**:

- `/` and `/discover` resolve in English; `/tr` and `/tr/discover` resolve in Turkish.
- `/api/health` returns a healthy response without requiring a database.
- `/login`, `/signup`, `/forgot-password` and `/reset-password` load in both languages; complete real email/GitHub flows **(SP-4, pending)**.
- Unknown route and unknown project slug return HTTP 404 in English and Turkish.
- Check profile/settings route behavior signed out and signed in **(SP-4, pending)**.
- Check session refresh and `NEXT_LOCALE` language selection **(SP-4, pending)**.
