"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { localizePath, toLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { format } from "@/i18n/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage } from "./errors";
import { homePath, safeRedirectPath } from "./redirect";

export type AuthFormState = {
  error?: string;
  success?: string;
  email?: string;
  // Set when login failed because the email address is not confirmed yet.
  unconfirmed?: boolean;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

// Server Actions cannot read the [lang] root param, so every auth form sends
// the page locale in a hidden "lang" field. Unknown values fall back to English.
function localeOf(formData: FormData) {
  const lang = toLocale(field(formData, "lang"));
  return { lang, copy: getDictionary(lang).auth };
}

type AuthCopy = ReturnType<typeof localeOf>["copy"];

function validateEmail(email: string, copy: AuthCopy) {
  return EMAIL_PATTERN.test(email) ? null : copy.messages.invalidEmail;
}

function validatePassword(password: string, copy: AuthCopy) {
  return password.length >= MIN_PASSWORD_LENGTH
    ? null
    : format(copy.messages.passwordLength, { min: MIN_PASSWORD_LENGTH });
}

// Absolute URL of this site, used for links in auth emails and OAuth.
async function siteOrigin() {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  if (origin) return origin;
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

// `next` is a public, already localized path ("/tr/submit"), so links in
// auth emails bring people back to the language they signed up in.
function callbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signIn(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { lang, copy } = localeOf(formData);
  const email = field(formData, "email").trim();
  const password = field(formData, "password");
  const next = safeRedirectPath(field(formData, "next"), homePath(lang));

  const invalid = validateEmail(email, copy) ?? (password ? null : copy.messages.enterPassword);
  if (invalid) return { error: invalid, email };
  if (!isSupabaseConfigured()) return { error: copy.messages.notConfigured, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return {
      error: authErrorMessage(error, copy),
      email,
      unconfirmed: error.code === "email_not_confirmed",
    };
  }

  redirect(next);
}

export async function signUp(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { lang, copy } = localeOf(formData);
  const email = field(formData, "email").trim();
  const password = field(formData, "password");
  const next = safeRedirectPath(field(formData, "next"), homePath(lang));

  const invalid = validateEmail(email, copy) ?? validatePassword(password, copy);
  if (invalid) return { error: invalid, email };
  if (!isSupabaseConfigured()) return { error: copy.messages.notConfigured, email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: callbackUrl(await siteOrigin(), next) },
  });

  if (error) return { error: authErrorMessage(error, copy), email };

  // Email confirmation disabled in Supabase: the user is signed in already.
  if (data.session) redirect(next);

  // Supabase returns the same response for new and existing addresses, so
  // the message does not reveal whether an account exists.
  return { success: format(copy.messages.confirmationSent, { email }), email };
}

export async function resendConfirmation(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { lang, copy } = localeOf(formData);
  const email = field(formData, "email").trim();
  const invalid = validateEmail(email, copy);
  if (invalid) return { error: invalid, email };
  if (!isSupabaseConfigured()) return { error: copy.messages.notConfigured, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: callbackUrl(await siteOrigin(), homePath(lang)) },
  });

  if (error) return { error: authErrorMessage(error, copy), email };
  return { success: format(copy.messages.confirmationResent, { email }), email };
}

export async function signInWithGitHub(formData: FormData) {
  const { lang } = localeOf(formData);
  const next = safeRedirectPath(field(formData, "next"), homePath(lang));
  const failure = `${localizePath(lang, "/login")}?error=oauth`;
  if (!isSupabaseConfigured()) redirect(failure);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: callbackUrl(await siteOrigin(), next) },
  });

  if (error || !data.url) redirect(failure);
  redirect(data.url);
}

export async function requestPasswordReset(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { lang, copy } = localeOf(formData);
  const email = field(formData, "email").trim();
  const invalid = validateEmail(email, copy);
  if (invalid) return { error: invalid, email };
  if (!isSupabaseConfigured()) return { error: copy.messages.notConfigured, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: callbackUrl(await siteOrigin(), localizePath(lang, "/reset-password")),
  });

  if (error) return { error: authErrorMessage(error, copy), email };
  return { success: format(copy.messages.resetSent, { email }), email };
}

export async function updatePassword(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { copy } = localeOf(formData);
  const password = field(formData, "password");
  const confirm = field(formData, "confirmPassword");

  const invalid =
    validatePassword(password, copy) ??
    (password === confirm ? null : copy.messages.passwordMismatch);
  if (invalid) return { error: invalid };
  if (!isSupabaseConfigured()) return { error: copy.messages.notConfigured };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) return { error: authErrorMessage(error, copy) };
  return { success: copy.messages.passwordUpdated };
}

export async function signOut(formData: FormData) {
  const { lang } = localeOf(formData);
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(homePath(lang));
}
