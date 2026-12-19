# UI/UX Audit and Improvement Spec

Date: 2026-12-20. Scope: the interface as of commit `c39c21f` (Phase 2 complete). Companion to [MVP_ROADMAP.md](MVP_ROADMAP.md).

## 1. Competitor comparison

Sites reviewed: Product Hunt, BetaList, Uneed, Hacker News Show, Stellar Ecosystem, Lumen Loop, Alchemy Dapps, IPFS Ecosystem, cyql.io. Peerlist and Indie Hackers refused automated fetching (HTTP 403) and are not covered.

| Site | Discovery | Item anatomy | Engagement | Credibility signals | Submission |
| --- | --- | --- | --- | --- | --- |
| Product Hunt | Daily, weekly and monthly leaderboards, topics | Rank, logo, name, tagline, topics, votes, comments | Upvote, comments, maker replies | Launch date, reviews, "Promoted" label | Sign-in first |
| BetaList | Search (`/` shortcut), 22 topics, date groups | Logo, name, tagline | Likes | Date stamps, "Editor's pick" | "Submit Startup" in header |
| Uneed | Search (⌘K), daily to yearly archives, categories | Rank, logo, name, tagline, rating | Upvotes, top 3 badges | Countdown, community leaderboard | "Submit a product" in header and hero |
| HN Show | Rank and pagination only | Rank, arrow, title, domain, points, author, age, comments | Upvote arrow, threads | Points and comments | "submit" in nav |
| Stellar Ecosystem | Facets with counts (category, tags, region, assets), A–Z sort | Logo, name, category, tags | None | Featured partners | "Want to be featured?" form |
| Lumen Loop | None visible | Name, category · status · tags, one line | None | "Funded", "Mainnet soon", license, audits | None visible |
| Alchemy Dapps | Chain and category facets, result count, pagination | Logo, name, category, chains with "+N" | None | Review disclosure, named data sources | None for listings |
| IPFS Ecosystem | Facet accordions with counts, "Time on IPFS" sort | List rendered client-side only | None | Time on IPFS | External form |
| cyql.io | Category chips with counts, ecosystems | Logo, name, chains, "New", tags | None | "Checked by hand", contract addresses | "Submit project", "Listing is free" |

### Patterns we adopt

1. **Ranked list with a separate vote control** (Product Hunt, HN, Uneed). Rows scan faster than a card grid. The upvote sits on its own at the right edge, apart from the link to the project.
2. **Plain-text maturity status** (Lumen Loop): Mainnet, Testnet, In development. Shown as a dot plus a word, so color is never the only signal.
3. **Filters and search in the URL** (deep links: Stellar's query-string detail pages show the cost of not doing this well). `/?category=DeFi&sort=new&q=lend` can be shared.
4. **Result count and a clear empty state** with a "Clear filters" action (Alchemy, IPFS).
5. **Keyboard search shortcut** (`/`, BetaList).
6. **Persistent "Submit" entry in the header plus a closing "Missing a project?" block** (BetaList, cyql).
7. **Curation and honesty disclosure** next to the list (cyql "checked by hand", Alchemy review note). For us: preview data is labelled as preview.
8. **Slug detail pages** `/projects/<slug>` (Product Hunt, Lumen Loop, cyql), server-rendered so crawlers see content.

### Patterns we reject

- Unverified scale claims in the hero ("110,000 makers"). Our hero has the same problem today.
- Paid or shuffled placement and labels inside the product name.
- Client-only directory rendering (IPFS list was empty to the fetcher).
- Emoji category chips (BetaList).
- Time-bucketed leaderboards for now: no launch dates exist until Phase 4, so "today/this week" would be fake.

## 2. Audit of the current interface

Severity: **H** high, **M** medium, **L** low.

| # | Area | Finding | Sev |
| --- | --- | --- | --- |
| A1 | Hero | "1,240+ builders", "380 projects", "100% Stellar" are invented numbers. | H |
| A2 | Hero | Decorative orbit graphic and a tall hero push the directory below the fold. | M |
| A3 | Discovery | Sample projects look real: invented vote counts and a "#1 this week" label. Nothing says they are sample data. | H |
| A4 | Controls | Dead or misleading controls: card arrow button does nothing; "View all projects", nav "Projects" and "Submit a project" all jump to the same anchor; nav "Builders" points at a CTA block. | H |
| A5 | Icons | Unicode glyphs used as icons (✳ ↗ ↓ ⌕ ☰ ✕ ↑ ▾). Rendering varies by font and screen readers announce them. | M |
| A6 | Upvote | One-way only; state not announced (`aria-pressed` missing on the old card); local-only behaviour not disclosed. | M |
| A7 | Sorting | "Trending" is total votes; "Newest" is array order. Labels promise more than the data supports. | M |
| A8 | Search | No result count, no clear button, empty state has no action, state lost on reload. | M |
| A9 | Type | Tags 9px, descriptions and meta 10–11px. Below comfortable reading size. | M |
| A10 | Focus | Inputs set `outline: none`; no consistent focus ring; no skip link. | H |
| A11 | Nav | "Discover" is always marked active, even on /login. | L |
| A12 | Mobile | Category tabs scroll horizontally and hide options. | L |
| A13 | Trust | No statement that the site is independent of the Stellar Development Foundation. Footer year hard-coded to 2025. | M |
| A14 | SEO | No `metadataBase`, Open Graph, canonical URLs, robots.txt, sitemap or structured data. Auth pages are indexable. | M |
| A15 | Profiles, submission, detail | Not built (Phases 3, 4). Cards cannot be opened. | M |

## 3. Proposed changes

Constraints: fixed palette (`#222831`, `#393E46`, `#FFD369`, `#EEEEEE`), existing components and routes, no new runtime dependencies, no fake data, no backend features from later phases.

1. **Tokens.** Add semantic tokens on top of the four brand colors: surfaces, borders, muted text, focus ring, type scale (12px minimum), spacing and control height. Fonts via `next/font` (already part of Next.js): Newsreader for headlines, Geist for UI text, Geist Mono for metadata labels.
2. **Icons.** One `Icon` component with inline SVG paths (arrow, search, menu, close, chevron, upvote, external, plus brand mark). Decorative icons are `aria-hidden`.
3. **Header.** Nav becomes Discover and Submit, with the active item from the current path. Skip link to `#main`.
4. **Hero.** Shorter. Honest copy, two actions (Explore projects, Submit a project). Remove invented metrics and the orbit graphic.
5. **Discovery.** Ranked list rows: rank, mark, name linking to the detail page, one-line description, category, status and tags, then a separate upvote button. Category chips wrap. Sorts renamed "Most upvoted" and "Recently added". Search, category and sort live in the URL. Result count announced with `aria-live`. Clear-search button, `/` shortcut, empty state with "Clear filters". A visible notice: sample listings, votes are not saved.
6. **Status.** `stage` field on `Project` with a `StatusBadge` (dot plus text). Set only where the real project status is publicly known; omitted otherwise.
7. **Upvote.** Toggle on and off, `aria-pressed`, accessible name including the count, visible "upvoted" state, 44px target.
8. **Project detail** `/projects/[slug]`: header with mark, name, description, status and upvote; "About" and "Details" sections; a clear preview notice. `noindex` while data is sample data. Unknown fields say "Not provided" rather than inventing links.
9. **Submit** `/submit`: explains that submissions open with Phase 4, lists what a listing will need, and links to sign-up. Labelled as not yet available. `noindex`.
10. **Footer.** Navigation links, independence disclaimer, no hard-coded year.
11. **Accessibility.** Global `:focus-visible` ring in the accent color, `prefers-reduced-motion`, 16px inputs on mobile, larger minimum text.
12. **SEO.** `metadataBase` from a new optional `NEXT_PUBLIC_SITE_URL`, title template, default Open Graph and Twitter cards, generated Open Graph image, canonical URLs on public pages, `robots.ts` (disallow `/auth/`), `noindex` on auth, submit and preview pages, `sitemap.ts` with indexable pages only, `WebSite` JSON-LD with a `SearchAction` (valid because `?q=` works).

### Not in this pass

Builder profiles (Phase 3), real submission (Phase 4), persisted votes (Phase 6), comments (Phase 7), time-bucketed leaderboards (need launch dates).

## 4. Independent review and resolutions

A fresh-context reviewer (Elephant-Goldfish "design critic" persona, read-only, no access to this conversation) reviewed sections 2 and 3 against the brand, honesty, accessibility and SEO requirements. Resolutions below supersede section 3 where they differ.

| # | Finding | Resolution |
| --- | --- | --- |
| R1 | Keeping invented vote counts and ranking by them stays dishonest even with a banner. Some sample entries were miscategorised (StellarX as a wallet) or not projects at all (Soroban is the platform). | Replace the sample set with real, well-known Stellar projects described from their public positioning, each with its official website. All vote counts start at 0. No rank column. The list is labelled "Seed listings". |
| R2 | "Recently added" is still array order. | Removed. Sorts: "Most upvoted" (ties by name) and "A–Z". |
| R3 | `useSearchParams` under Cache Components renders only the Suspense fallback into static HTML. | The fallback renders the full default list from the same components, so crawlers and no-JS visitors see every listing and there is no layout shift. |
| R4 | URL sync edge cases. | `router.replace` with `scroll: false`; search debounced 250 ms; unknown params fall back to defaults; local state owns the input after mount; the result count is announced from the debounced value; `/` ignored inside editable fields or with modifier keys. |
| R5 | `usePathname` in the root layout can block prerendering. | Active nav state lives in a small client `NavLinks` inside `<Suspense>`, fallback without an active item. Rules: Discover is active on `/` and `/projects/*`; Submit on `/submit`. `MobileMenu` no longer reads the path. |
| R6 | Detail route needs a slug, non-empty `generateStaticParams` and `notFound()`. | Add `slug` to `Project`; slugs are unique by construction in the seed file; `generateStaticParams` returns every seed slug; unknown slugs call `notFound()`. |
| R7 | A footer year from `new Date()` breaks prerendering. | Footer has no year. |
| R8 | Optional public site URL leads to wrong canonicals on preview deploys. | Server-only `SITE_URL`, falling back to `VERCEL_PROJECT_PRODUCTION_URL`. With neither set, the site is `noindex` and URLs use `http://localhost:3000`. |
| R9 | `SearchAction` JSON-LD is obsolete and would claim server-side search. | Plain `WebSite` JSON-LD only. |
| R10 | Inconsistent indexing rule. | Home is indexable: seed listings are real projects with accurate descriptions and the label says how they were added. Project pages stay `noindex` until teams submit full listings (thin content). Auth, reset and submit pages are `noindex` and not blocked in robots.txt, so crawlers can see the directive. robots.txt disallows `/auth/` only. Canonical for `/?q=…` is `/`. |
| R11 | Off-palette project accents (blue, violet, pink…) and unassigned status colors. | Project marks use brand colors only. Status is a shape plus text: filled dot for Mainnet, ring for Testnet, dashed ring for In development. |
| R12 | Accent focus ring disappears on accent buttons; muted text contrast is borderline. | Focus ring: 2px accent outline with a 2px offset, so the page background separates it from accent fills. Muted text raised to at least 4.5:1 on both `#222831` and `#393E46`. |
| R13 | Upvote state would differ between list and detail page. | One small client store (`useSyncExternalStore` plus `sessionStorage`) shared by every upvote button. Accessible name: "Upvote {name}, {n} upvotes" with `aria-pressed`. |
| R14 | Three font families cost weight and need network at build. | Two families: Newsreader (400, 500, italic) for headlines and Geist (400, 500, 600) for text, Latin subset. |
| R15 | Proxy runs Supabase on metadata routes. | Matcher excludes `robots.txt`, `sitemap.xml`, `opengraph-image` and `icon` routes. The generated Open Graph image uses the default font. |
| R16 | `/submit` links to sign-up, which redirects signed-in users. | The call to action reads the session: signed-out visitors get "Create an account", signed-in users are told they are ready for when submissions open. |

## 5. Implementation and verification

Implemented sections 3 and 4. Then [unslop-anything](https://github.com/erkamyaman/unslop-anything) reviewed the result: its code detector, screenshots at 375–1920 px, and a fresh-context look. That pass removed:

- the repeated yellow-italic headline device;
- tracked-capital labels;
- the numbered "how it works" block;
- the dominant zero-vote boxes;
- identical letter tiles;
- chip counts that contradicted the search.

The full visit report is in `.unslop-anything/visits/`.

Skills used:

| Skill | Use |
| --- | --- |
| UI/UX Pro Max | Local search for UX, accessibility and typography rules. Its generated palette (purple and green) was rejected: the brand palette is fixed. |
| Elephant-Goldfish | Its design-critic reviewer prompt ran as a fresh-context subagent on this spec (section 4). The plugin itself was not installed: its workflow pauses for user approval between phases. |
| seo-skills | Used as a reference checklist (robots, canonical, sitemap, structured data). Its scripts were not run: its onboarding is interactive and its rules require draft PRs, which conflicts with this repository's push-to-main workflow. |
| unslop-anything | Review and fix pass, as above. |

### Known limitations

- An unknown `/projects/<slug>` renders the 404 page with `noindex`. Some responses return HTTP 200, because the page streams before `notFound()` runs. This is the documented behaviour of streamed pages under Cache Components.
- Upvotes are stored per browser session until account voting launches (Phase 6).
- Project logos are initials until teams upload logos (Phase 4).
