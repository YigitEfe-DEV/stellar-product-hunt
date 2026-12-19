# Stellar Product Hunt

A community-driven home for the people building a more open financial system on Stellar. Discover ecosystem projects, meet builders, and share what you are making.

## Product vision

Stellar Product Hunt helps the Stellar community find useful projects and helps builders reach the people who can use and support their work. Anyone can register. Stellar Ambassador verification is a separate application and manual administrator review process.

## Features

- Discover Stellar ecosystem projects by category and popularity
- Search the project directory and switch between trending and newest
- Upvote projects in the discovery interface
- Responsive, dark-first interface using the Stellar Product Hunt palette
- Planned: accounts, developer profiles, project publishing, comments, and ambassador verification

## Stack

- Next.js App Router and React
- TypeScript
- Tailwind CSS 4
- Supabase PostgreSQL, Auth, and Storage (`@supabase/ssr` clients ready; features planned)
- GitHub OAuth and email authentication (integration planned)

## Getting started

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The current discovery page uses sample project data; Supabase credentials are not required until authentication and persistence are implemented.

## Environment variables

See `.env.example`. Never commit `.env.local` or production secrets.

| Variable | Exposure | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Browser and server clients |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Browser and server clients |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Not used yet (admin tasks, Phase 9) |

## Supabase clients

- `src/lib/supabase/client.ts`: `createClient()` for Client Components (`createBrowserClient`).
- `src/lib/supabase/server.ts`: async `createClient()` for Server Components, Server Functions and Route Handlers (`createServerClient` with Next.js cookies). Marked `server-only`.
- `src/lib/supabase/env.ts`: reads and checks the public environment variables.

Both clients use the anon key, so row level security always applies. The service role key must never reach the browser.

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
  components/
    layout/             Header, Footer, BrandLink (shared site shell)
    home/               Homepage sections: Hero, SubmitProjectCta
    projects/           ProjectDiscovery, ProjectFilters, ProjectGrid, ProjectCard
  lib/
    types.ts            Shared domain types
    utils.ts            Project filtering and sorting
    sample-projects.ts  Sample data until projects live in Supabase
    supabase/           Browser and server Supabase clients
docs/                   Product roadmap
```

## Roadmap

See [docs/MVP_ROADMAP.md](docs/MVP_ROADMAP.md) for the ten implementation phases.
