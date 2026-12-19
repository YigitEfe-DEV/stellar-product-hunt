export const navLinks = [
  { href: "/", label: "Discover", matches: (path: string) => path === "/" || path.startsWith("/projects") },
  { href: "/submit", label: "Submit a project", matches: (path: string) => path.startsWith("/submit") },
];
