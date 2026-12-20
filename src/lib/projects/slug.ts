const reservedSlugs = new Set([
  "new",
  "submit",
  "search",
  "discover",
  "api",
  "auth",
  "login",
  "signup",
  "settings",
]);

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export function isReservedSlug(value: string) {
  return reservedSlugs.has(value.toLowerCase());
}
