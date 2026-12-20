# Policy and trust gaps

This is an inventory of current product surfaces, not legal advice or legal text.

| Area | Exists today | Missing / gap |
| --- | --- | --- |
| Terms of use | No terms page or acceptance flow was found in the current routes. | Terms covering accounts, submissions, votes, acceptable use, removal and service changes. |
| Privacy notice | No privacy page or linked notice was found. The app processes authentication/session data through Supabase and public profile data. | Explain data collected, purpose, retention, processors, user choices/rights and contact route. |
| Community guidelines | No guidelines page or linked rules were found. | Rules for project submissions, profiles, votes and future comments, plus enforcement and appeal expectations. |
| Moderation/contact path | No user-facing report, support or moderation contact route was found. Moderation is described as planned work in the roadmap. | A monitored contact/report mechanism, triage ownership, response expectations and moderation procedure. |
| SDF trademark and independence | EN/TR footer copy says the project is independent and not affiliated with, sponsored or endorsed by the Stellar Development Foundation. README describes the separate Stellar logo and brand policy. | Verify the disclaimer and branding against current SDF requirements before launch; ensure the name/asset use is approved. |
| Cookies: `NEXT_LOCALE` | Language switch writes a `NEXT_LOCALE` preference cookie (`SameSite=Lax`, path `/`, finite max age); proxy reads it to choose locale. | Explain this preference cookie in a privacy/cookie notice and provide a clear account of its duration and purpose. |
| Cookies: Supabase auth | Supabase SSR clients read/write auth session cookies; proxy refreshes and forwards them. | Document authentication/session cookie purpose, lifecycle and provider processing in the privacy/cookie notice. Confirm attributes and production behavior with Supabase **(SP-4, pending)**. |

No legal copy has been drafted here. The SDF notice is present in the English and Turkish footer dictionaries; the other policy/contact surfaces above were not found in the current app routes or docs.
