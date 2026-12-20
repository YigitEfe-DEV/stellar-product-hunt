import { defaultLocale, localizePath, type Locale } from "@/i18n/config";

// Only allow same-site relative paths as post-auth redirect targets,
// so ?next= cannot send users to another origin. The fallback is the home
// page of the given locale ("/" or "/tr").
export function safeRedirectPath(value: unknown, fallback = localizePath(defaultLocale, "/")) {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}

export function homePath(lang: Locale) {
  return localizePath(lang, "/");
}
