# Seed listing assets

Logos and covers for the seed listings in `src/lib/projects/seed.ts`. Every
file was downloaded from the project's own official website (or its official brand page) on 2026-12-20
and only converted (metadata stripped, PNG/JPEG re-encoded) and downscaled:
logos to at most 256 x 256, covers to at most 1600 px wide. Nothing was
redrawn, cropped or edited. The marks belong to their owners and are used
only to identify each project.

| Project | File | Size | Source URL | Found via |
| --- | --- | --- | --- | --- |
| Blend | `blend/logo.png` | 256 x 256 | https://cdn.prod.website-files.com/63ff7d58715f3d565376d770/6a7110f9e45e9e88fe30832c_blend.logo-gg%403x.png | 512 x 512 `<link rel="icon">` on https://www.blend.capital |
| Aquarius | `aquarius/logo.png` | 128 x 128 | https://aqua.network/favicon.png | `<link rel="icon">` on https://aqua.network |
| Aquarius | `aquarius/cover.png` | 1388 x 694 | https://aqua.network/assets/img/open_graph_new.png | `og:image` on https://aqua.network |
| StellarX | `stellarx/logo.png` | 180 x 180 | https://www.stellarx.com/images/ios/touch-icon.png | `apple-touch-icon` on https://www.stellarx.com |
| StellarX | `stellarx/cover.png` | 1200 x 630 | https://www.stellarx.com/images/banners/default.png | `og:image` on https://www.stellarx.com |
| LOBSTR | `lobstr/logo.png` | 256 x 256 | https://lobstr.co/site/icon-512.png?v=d3a26023 | 512 x 512 icon in https://lobstr.co/site/manifest.webmanifest |
| LOBSTR | `lobstr/cover.jpg` | 1600 x 840 | https://lobstr.co/site/share.png?v=644ad34b | `og:image` on https://lobstr.co (2400 x 1260 original) |
| Varial | `varial/logo.png` | 256 x 256 | https://varialwallet.com/brand/varial-brand-assets.zip (`varial-icon-256.png`) | Official brand page https://varialwallet.com/brand, which offers the pack so apps can update their branding |
| Varial | `varial/cover.jpg` | 1600 x 840 | https://varialwallet.com/images/og-image.png | `og:image` on https://varialwallet.com (2400 x 1260 original) |
| StellarExpert | `stellarexpert/logo.png` | 192 x 192 | https://stellar.expert/android-chrome-192x192.png | icon in https://stellar.expert/manifest.json |

## Not included

- **Freighter**: renamed Varial. https://www.freighter.app redirects (HTTP 301)
  to https://varialwallet.com, whose brand page is titled "Freighter is now
  Varial". The listing uses the Varial name and assets; no Freighter branding
  is kept.
- **Stellar Laboratory logo**: the Lab's icon is the official Stellar logo.
  That logo appears on this site only in the separate "Built on Stellar"
  link, so the listing uses "SL" initials.
- **Covers for Blend, Stellar Laboratory and StellarExpert**: their sites
  publish no `og:image`, so these listings have no cover.
