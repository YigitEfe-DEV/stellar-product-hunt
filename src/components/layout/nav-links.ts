export const navLinks = [
  {
    href: "/discover",
    label: "Discover",
    matches: (path: string) => path.startsWith("/discover") || path.startsWith("/projects"),
  },
  { href: "/submit", label: "Submit a project", matches: (path: string) => path.startsWith("/submit") },
];
