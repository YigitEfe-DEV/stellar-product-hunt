# Unslop-anything review: home, project detail, submit, login

Date: 2026-12-20. Scope: `/`, `/projects/[slug]`, `/submit`, `/login`, `/signup`. Tasks: find a Stellar project; upvote it; start listing your own.

Method: production build, headless Chromium screenshots at 375, 768, 1280 and 1920 px (dark only: the product is dark-first with no light theme); Playwright walk of the main interactions; `detect.js --platform web` on `src/`; one fresh-context look at the screenshots.

## Findings and outcome

| Finding | Where | Outcome |
| --- | --- | --- |
| Tracked-capital eyebrow above nearly every heading | globals.css `.eyebrow`, section labels | Fixed: sentence case, no tracking; redundant labels removed |
| Same yellow-italic-word heading repeated on every page | Home, CTA, submit, auth | Fixed: kept only in the home hero |
| Numbered "how it works" block pushed the list below the fold | Hero | Removed |
| Identical "S" tiles for three projects | Project marks | Fixed: two-letter initials (SL, SE, SX) |
| Every vote box showed "0" and dominated each row | Upvote | Fixed: count shown only above zero; accessible name still states the count |
| Category counts contradicted an empty search | Filter chips | Fixed: counts follow the search |
| Row dividers ran past the container edge | Project rows | Fixed |
| Footer floated mid-screen on short pages | Layout | Fixed: sticky footer |
| Vague nav label "Submit" | Header | Fixed: "Submit a project" |
| "Something went wrong" fallback | Auth errors | Fixed: names the failure and the next step |
| "Welcome back" greeting | Login | Removed |
| GitHub button had no mark | Auth | Fixed |
| "Source code: Not provided" dead row | Detail page | Removed |
| Click handler on the mobile menu container (`clickable-div`) | MobileMenu.tsx:44 | Accepted: it only closes the panel after a click on a real link or submit button inside it; no action depends on it |
| Status dot (`status-dot`) | globals.css | Accepted: real status, always with a text label and a distinct shape |

## Verified in the browser

Upvote toggles and stays in sync between the list and the detail page; category, search and sort are written to the URL and restored on reload; unknown query values fall back to defaults; `/` focuses search; first Tab reaches "Skip to content"; mobile menu opens and closes with Escape; no console errors.

## Not checked

- Light theme: there is none, by design.
- 200% browser zoom and a real screen reader were not tested.
- Performance was not profiled.
- Signed-in header states were not tested, because no Supabase project is configured.
