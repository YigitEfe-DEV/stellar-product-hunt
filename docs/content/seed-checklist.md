# Seed listing checklist

Every seed listing in `src/lib/projects/seed.ts` passed this checklist. A
project is added only when its name, official URL, category and one-line
description are verified from the project's own site (or, where the site is
a client-side app, from its official GitHub organization or docs). Asset
sources and sizes are recorded file by file in `public/projects/SOURCES.md`.

Rules for every listing:

- Official URL: the address the project itself publishes, opened and checked
  for a working page that names the project and Stellar.
- Description: one factual line, at most 120 characters, written from the
  project's own wording. No metrics, no team members, no endorsement claims.
- Status: `live` only when the site shows a working product or mainnet
  deployment.
- Assets: raster files only, from the project's own site (icon, manifest or
  `og:image`) or official brand page. Downscaled and re-encoded, never edited.
  When no clean asset exists, the listing shows initials.
- Brand use: the marks belong to their owners and are shown only to identify
  each project. The directory is a community project; listings do not imply
  any endorsement by the project or by the Stellar Development Foundation.

Last checked for all rows: **2026-12-20**.

## Seed projects

| Project | Official URL (verified) | Category | Description source | Logo / cover source | License / brand-use note |
| --- | --- | --- | --- | --- | --- |
| Blend | https://www.blend.capital | defi | Official site | Logo: site icon. No cover (no `og:image`) | Identification only |
| Aquarius | https://aqua.network | defi | Official site | Logo: favicon. Cover: `og:image` | Identification only |
| StellarX | https://www.stellarx.com | defi | Official site | Logo: `apple-touch-icon`. Cover: `og:image` | Identification only |
| LOBSTR | https://lobstr.co | wallets | Official site | Logo: web manifest icon. Cover: `og:image` | Identification only |
| Varial | https://varialwallet.com/ | wallets | Official site and brand page ("Freighter is now Varial") | Logo: official brand pack. Cover: `og:image` | Brand pack offered for apps to update their branding |
| Stellar Laboratory | https://lab.stellar.org | developer-tools | Official site | None: the icon is the Stellar logo. Initials "SL" | Stellar logo not reused as a project logo |
| StellarExpert | https://stellar.expert | analytics | Official site | Logo: web manifest icon. No cover | Identification only |
| Soroswap | https://soroswap.finance | defi | Official site ("routes each swap across every Stellar DEX and AMM"); contracts at github.com/soroswap/core | Logo: `apple-touch-icon`. Cover: `og:image` | Identification only |
| Reflector | https://reflector.network | infrastructure | Official site (title and meta description: decentralized price oracle for Stellar) | Logo: `apple-touch-icon`. No cover | Identification only |
| Allbridge Core | https://core.allbridge.io | infrastructure | Official site ("Fast & Secure Stablecoin Bridge"); Stellar listed as a supported chain in the official docs at docs-core.allbridge.io | Logo: site icon. Cover: `og:image` | Identification only |
| MoneyGram Ramps | https://xramps.moneygram.com | anchors-ramps | Official site ("USDC Cash On/Off-Ramps on Solana & Stellar"); SEP-24 per developers.stellar.org/docs/tools/ramps/moneygram | Logo: `apple-touch-icon`. No cover | Identification only. MoneyGram marks are trademarks of MoneyGram |
| Benji | https://digitalassets.franklintempleton.com/benji/ | real-world-assets | Official Franklin Templeton page (timeline: "2021 April Stellar Network Available and FOBXX fund launched") | Logo: web manifest icon. No cover (`og:image` returns 404) | Identification only. Benji and Franklin Templeton marks belong to Franklin Templeton |
| Etherfuse | https://etherfuse.com | real-world-assets | Official site (title "Tokenized government bonds: CETES, Treasuries, Gilts"; Stellar listed among networks) | No logo (favicon has white corners). Cover: `og:image` | Identification only |
| Beans | https://www.beansapp.com | payments | Official site (wallet-to-wallet transfers, MoneyGram cash-out, Stellar network withdrawals in FAQ) | Logo: `apple-touch-icon`. Cover: `og:image` | Identification only |
| Stellar Wallets Kit | https://stellarwalletskit.dev | developer-tools | Official docs site ("All wallets through one library"); repo github.com/Creit-Tech/Stellar-Wallets-Kit | None: no icon published. Initials "SW" | n/a |
| Mercury | https://mercurydata.app | developer-tools | Official site ("the fastest, most flexible indexer for Stellar") | None: icon unusable on a dark tile. Initials "M" | n/a |
| Albedo | https://albedo.link | wallets | Official site ("Single access point to Stellar universe") and github.com/stellar-expert/albedo | Logo: web manifest icon. No cover | Identification only |
| Scopuly | https://scopuly.com | wallets | Official site (non-custodial Stellar DeFi wallet: trading, swaps, payments, pools) | Logo: site icon. No cover | Identification only |
| Rabet | https://rabet.io | wallets | Official site ("open-source wallets for the Stellar network") and github.com/rabetofficial/rabet-extension | Logo: site favicon (128 px PNG). Cover: `og:image` | Identification only |

## Pending candidates

Not added. Re-check before adding; each needs the same verification as above.

| Candidate | Reason it is pending |
| --- | --- |
| Phoenix (phoenix-hub.io) | https://www.phoenix-hub.io and https://app.phoenix-hub.io returned HTTP 402 on 2026-12-20, so the product could not be confirmed as live. |
| xBull Wallet (xbull.app) | https://xbull.app failed with a TLS error on 2026-12-20. The GitHub repo (Creit-Tech/xBull-Wallet) is not archived but had no pushes since 2025-08. |
| Lumenswap (lumenswap.io) | Site loads, but its wallet list still names Freighter (renamed Varial) and no recent activity could be confirmed from an official source. |
| Vibrant (vibrantapp.com) | https://vibrantapp.com now redirects to Vesseo (vesseoapp.com), whose page does not mention Stellar. The rebrand and network could not be confirmed. |
| Circle USDC on Stellar | Verified (https://www.circle.com/multi-chain-usdc/stellar) but it is an asset, not a project listing, and Circle's brand rules restrict logo use. Decide on policy for asset listings first. |
| Hana (hana.network) | The site describes "Hypercasual Finance" with no mention of Stellar. |
| StellarChain (stellarchain.io) | Verified and active (live explorer). Left out to keep the seed at 19 and avoid a second explorer next to StellarExpert; can be added as-is. |
| Comet, YieldBlox, Ultra Stellar | Not researched in this pass. |
