import type { AuthError } from "@supabase/supabase-js";
import type { Dictionary } from "@/i18n/dictionaries/en";

type AuthCopy = Dictionary["auth"];

// Localized message for a Supabase Auth error code.
export function authErrorMessage(error: AuthError, copy: AuthCopy) {
  const messages: Record<string, string> = copy.errors;
  return (error.code && messages[error.code]) || copy.messages.generic;
}

// Localized message for a ?error= code set by our own redirects.
export function redirectErrorMessage(code: string, copy: AuthCopy): string | null {
  const messages: Record<string, string> = copy.redirectErrors;
  return messages[code] ?? null;
}
