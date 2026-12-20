# Policy and trust gaps

This is an operational inventory of current product surfaces before public launch, not legal advice or drafted legal copy.

| Area | Exists today | Missing / gap |
| --- | --- | --- |
| Terms of use | No terms page or acceptance flow is currently routed. | Terms covering accounts, project submissions, uploaded media rights, votes, comments, ambassador verification, moderation removal, and service changes. |
| Privacy notice | No privacy page or linked notice is currently routed. The app processes auth/session data, profiles, projects, votes, comments, and ambassador applications in Supabase. | Explain collected data, purpose, retention, subprocessors (Supabase, hosting provider, GitHub OAuth), user deletion/export rights, and contact address. |
| Community guidelines | Ambassador verification and admin moderation tools (`/ambassador`, `/admin`) are implemented; no public rules page is linked yet. | Publish clear rules for project submissions, discussions, voting integrity, ambassador eligibility, enforcement, and appeals. |
| User report / contact path | Administrators can review applications and moderate projects, comments, and badges in `/admin`, but no public "Report" button or support email is exposed to members yet. | Add a monitored contact or report mechanism with triage ownership and response SLA. |
| SDF trademark and independence | EN/TR footer copy states the project is independent and not affiliated with, sponsored, or endorsed by the Stellar Development Foundation; README documents the press-kit Stellar logo placement and temporary working name. | Confirm final neutral brand name (e.g., Orbit) and verify disclaimer/logo compliance against current SDF brand policy before broad marketing. |
| Cookies: `NEXT_LOCALE` | Language switcher sets a `NEXT_LOCALE` preference cookie (`SameSite=Lax`, path `/`, finite max age); `src/proxy.ts` reads it for locale negotiation. | Document this preference cookie's purpose and lifetime in the privacy/cookie notice. |
| Cookies: Supabase auth | Supabase SSR clients read and refresh auth session cookies; `src/proxy.ts` forwards refreshed cookies. | Document authentication/session cookies and verify production cookie flags (`Secure`, `SameSite`, domain) on the live deployment. |

No legal copy has been drafted here. Before public launch, publish the legal/policy pages above and link them from the footer.
