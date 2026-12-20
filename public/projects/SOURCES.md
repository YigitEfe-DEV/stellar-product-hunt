# Seed listing assets

Logos and covers for the seed listings in `src/lib/projects/seed.ts`. Every
file was downloaded from the project's own official website (or its official brand page) on 2026-12-20
and only converted (metadata stripped, PNG/JPEG/WebP re-encoded) and downscaled:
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
| Soroswap | `soroswap/logo.png` | 180 x 180 | https://soroswap.finance/apple-touch-icon.png | Served at the standard `apple-touch-icon` path on https://soroswap.finance (the page links only a 106 px `favicon.ico` of the same mark) |
| Soroswap | `soroswap/cover.jpg` | 1200 x 630 | https://soroswap.finance/og-image-v2.png | `og:image` on https://soroswap.finance |
| Reflector | `reflector/logo.png` | 180 x 180 | https://reflector.network/apple-touch-icon.png | `apple-touch-icon` on https://reflector.network |
| Allbridge Core | `allbridge-core/logo.png` | 192 x 192 | https://core.allbridge.io/assets/icons/favicons/android-chrome-192x192.png | 192 x 192 `<link rel="icon">` on https://core.allbridge.io |
| Allbridge Core | `allbridge-core/cover.jpg` | 1600 x 900 | https://core.allbridge.io/assets/images/social.png | `og:image` on https://core.allbridge.io (1920 x 1080 original) |
| MoneyGram Ramps | `moneygram-ramps/logo.png` | 180 x 180 | https://xramps.moneygram.com/apple-touch-icon.png | `apple-touch-icon` on https://xramps.moneygram.com (https://www.moneygram.com/stellar redirects there) |
| Benji | `benji/logo.png` | 256 x 256 | https://digitalassets.franklintempleton.com/icons/icon-512x512.png?v=7384196c3e562084ddd94f1d3a037ef0 | 512 x 512 icon in https://digitalassets.franklintempleton.com/manifest.webmanifest ("Invest with Benji") |
| Etherfuse | `etherfuse/cover.png` | 1200 x 630 | https://etherfuse.com/og-image.png | `og:image` on https://etherfuse.com |
| Beans | `beans/logo.png` | 256 x 256 | https://cdn.prod.website-files.com/642fb32de87a48d3c780840d/66a211c963f69fa783e2f75a_Ontwerp%20zonder%20titel%20(20).jpg | `apple-touch-icon` on https://www.beansapp.com (JPEG re-encoded as PNG) |
| Beans | `beans/cover.jpg` | 1600 x 772 | https://cdn.prod.website-files.com/642fb32de87a48d3c780840d/6463d8ef19a474f54b9825ca_Open-graph-Beans.webp | `og:image` on https://www.beansapp.com (3684 x 1778 WebP original) |
| Albedo | `albedo/logo.png` | 256 x 256 | https://albedo.link/android-chrome-512x512.png | 512 x 512 icon in https://albedo.link/site.webmanifest |
| Scopuly | `scopuly/logo.png` | 192 x 192 | https://scopuly.com/favicon/android-icon-192x192.png | 192 x 192 `<link rel="icon">` on https://scopuly.com |
| Rabet | `rabet/logo.png` | 128 x 128 | https://rabet.io/favicon.ico | `shortcut icon` on https://rabet.io (a 128 x 128 PNG served as `.ico`) |
| Rabet | `rabet/cover.png` | 1440 x 720 | https://rabet.io/images/rabet-share.png | `og:image` on https://rabet.io |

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
- **Logos for Etherfuse, Mercury and Stellar Wallets Kit**: Etherfuse's only
  icon (https://etherfuse.com/favicon.ico) has opaque white corners around a
  rounded tile, and Mercury's icon (https://mercurydata.app/icon.png) is a
  black mark on transparency that disappears on the dark tile, while its
  https://mercurydata.app/logo.png has a transparency checkerboard baked into
  the pixels. Fixing either would mean editing the mark, so these listings use
  initials. https://stellarwalletskit.dev publishes no icon of its own.
- **Covers for Reflector, MoneyGram Ramps, Benji, Mercury, Albedo, Scopuly and
  Stellar Wallets Kit**: no `og:image`, or (Benji) the `og:image` URL returns
  HTTP 404, so these listings have no cover.
- Only raster files were downloaded. No SVG from any site is used.
