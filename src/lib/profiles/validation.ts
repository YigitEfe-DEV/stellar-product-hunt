// Profile field rules shared by the edit form and the Server Action. The
// database enforces the same rules (supabase/migrations/*_create_profiles.sql);
// keep both in sync. Messages come from the active dictionary
// (dict.profileMessages).

import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";

type Messages = Dictionary["profileMessages"];

export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{1,28}[a-z0-9]$/;
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
export const DISPLAY_NAME_MAX = 60;
export const BIO_MAX = 280;
export const URL_MAX = 200;

export const RESERVED_USERNAMES = new Set([
  "admin", "administrator", "api", "app", "auth", "callback", "dashboard",
  "discover", "help", "login", "logout", "me", "moderator", "new", "null", "orbit",
  "profile", "projects", "reset-password", "root", "settings", "signup",
  "stellar", "stellar-hunt", "submit", "support", "system", "u", "undefined",
]);

export type ProfileField = "username" | "displayName" | "bio" | "websiteUrl" | "githubUrl";
export type ProfileErrors = Partial<Record<ProfileField, string>>;

export type ProfileInput = {
  username: string;
  displayName: string | null;
  bio: string | null;
  websiteUrl: string | null;
  githubUrl: string | null;
};

export function validateUsername(value: string, m: Messages): string | null {
  if (value.length < USERNAME_MIN) return format(m.minChars, { min: USERNAME_MIN });
  if (value.length > USERNAME_MAX) return format(m.maxChars, { max: USERNAME_MAX });
  if (value !== value.toLowerCase()) return m.lowercase;
  if (!USERNAME_PATTERN.test(value)) return m.usernamePattern;
  if (RESERVED_USERNAMES.has(value)) return m.usernameReserved;
  return null;
}

function emptyToNull(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

// Accepts "example.com" or a full URL; stores an absolute http(s) URL.
function normalizeWebsite(value: string, m: Messages): { value: string | null; error?: string } {
  const raw = emptyToNull(value);
  if (!raw) return { value: null };
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) {
      throw new Error("invalid");
    }
    const normalized = url.toString().replace(/\/$/, "");
    if (normalized.length > URL_MAX) return { value: null, error: m.linkTooLong };
    return { value: normalized };
  } catch {
    return { value: null, error: m.websiteInvalid };
  }
}

// Accepts "octocat", "@octocat" or a github.com profile URL.
function normalizeGithub(value: string, m: Messages): { value: string | null; error?: string } {
  const raw = emptyToNull(value);
  if (!raw) return { value: null };
  const login = raw
    .replace(/^@/, "")
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/\/+$/, "");
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(login)) {
    return { value: null, error: m.githubInvalid };
  }
  return { value: `https://github.com/${login}` };
}

export function parseProfileForm(
  formData: FormData,
  m: Messages,
): { input: ProfileInput; errors: ProfileErrors } {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };

  const errors: ProfileErrors = {};
  const username = text("username").trim();
  const displayName = emptyToNull(text("displayName"));
  const bio = emptyToNull(text("bio").replace(/\r\n/g, "\n"));
  const website = normalizeWebsite(text("websiteUrl"), m);
  const github = normalizeGithub(text("githubUrl"), m);

  const usernameError = validateUsername(username, m);
  if (usernameError) errors.username = usernameError;
  if (displayName && displayName.length > DISPLAY_NAME_MAX) {
    errors.displayName = format(m.maxChars, { max: DISPLAY_NAME_MAX });
  }
  if (bio && bio.length > BIO_MAX) errors.bio = format(m.maxChars, { max: BIO_MAX });
  if (website.error) errors.websiteUrl = website.error;
  if (github.error) errors.githubUrl = github.error;

  return {
    input: { username, displayName, bio, websiteUrl: website.value, githubUrl: github.value },
    errors,
  };
}
