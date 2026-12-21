// A project shown on a decorative cube around the signup page's black hole.
// Plain data, no three.js: passed from the server page through AuthShell.
export type OrbitLogo = {
  slug: string;
  name: string;
  // Logo URL (a path under /public or an https URL); initials without one.
  logo?: string;
};
