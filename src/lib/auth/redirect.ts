// Only allow same-site relative paths as post-auth redirect targets,
// so ?next= cannot send users to another origin.
export function safeRedirectPath(value: unknown, fallback = "/") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
