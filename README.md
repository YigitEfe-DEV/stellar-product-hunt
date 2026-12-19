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
- Supabase PostgreSQL, Auth, and Storage (integration planned)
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

See `.env.example` for the names reserved for the upcoming Supabase integration. Never commit `.env.local` or production secrets.

## Brand palette

| Token | Hex |
| --- | --- |
| Primary | `#222831` |
| Secondary | `#393E46` |
| Accent | `#FFD369` |
| Light | `#EEEEEE` |

## Project structure

```text
src/app/       App Router routes, global layout, and design tokens
src/components Shared interface components (next implementation phases)
src/lib/       Supabase and domain helpers (next implementation phases)
docs/          Product roadmap and implementation notes
public/        Static assets
```

## Roadmap

See [docs/MVP_ROADMAP.md](docs/MVP_ROADMAP.md) for the ten implementation phases.
