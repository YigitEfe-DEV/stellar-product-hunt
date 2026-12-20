// Main navigation. `href` is locale-free; `matches` receives a locale-free
// pathname (see stripLocale) and `labelKey` points into dict.nav.
export const navLinks = [
  {
    href: "/discover",
    labelKey: "discover",
    matches: (path: string) => path.startsWith("/discover") || path.startsWith("/projects"),
  },
  { href: "/submit", labelKey: "submit", matches: (path: string) => path.startsWith("/submit") },
] as const;
