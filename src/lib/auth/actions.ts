"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage } from "./errors";
import { safeRedirectPath } from "./redirect";

export type AuthFormState = {
  error?: string;
  success?: string;
  email?: string;
  // Set when login failed because the email address is not confirmed yet.
  unconfirmed?: boolean;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const NOT_CONFIGURED: AuthFormState = {
  error: "Authentication isn’t configured yet. Add the Supabase keys to .env.local.",
};

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function validateEmail(email: string) {
  return EMAIL_PATTERN.test(email) ? null : "Enter a valid email address.";
}

function validatePassword(password: string) {
  return password.length >= MIN_PASSWORD_LENGTH
    ? null
    : `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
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

function callbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signIn(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = field(formData, "email").trim();
  const password = field(formData, "password");
  const next = safeRedirectPath(field(formData, "next"));

  const invalid = validateEmail(email) ?? (password ? null : "Enter your password.");
  if (invalid) return { error: invalid, email };
  if (!isSupabaseConfigured()) return { ...NOT_CONFIGURED, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return {
      error: authErrorMessage(error),
      email,
      unconfirmed: error.code === "email_not_confirmed",
    };
  }

  redirect(next);
}

export async function signUp(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = field(formData, "email").trim();
  const password = field(formData, "password");
  const next = safeRedirectPath(field(formData, "next"));

  const invalid = validateEmail(email) ?? validatePassword(password);
  if (invalid) return { error: invalid, email };
  if (!isSupabaseConfigured()) return { ...NOT_CONFIGURED, email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: callbackUrl(await siteOrigin(), next) },
  });

  if (error) return { error: authErrorMessage(error), email };

  // Email confirmation disabled in Supabase: the user is signed in already.
  if (data.session) redirect(next);

  // Supabase returns the same response for new and existing addresses, so
  // the message does not reveal whether an account exists.
  return {
    success: `We sent a confirmation link to ${email}. Open it to activate your account.`,
    email,
  };
}

export async function resendConfirmation(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = field(formData, "email").trim();
  const invalid = validateEmail(email);
  if (invalid) return { error: invalid, email };
  if (!isSupabaseConfigured()) return { ...NOT_CONFIGURED, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: callbackUrl(await siteOrigin(), "/") },
  });

  if (error) return { error: authErrorMessage(error), email };
  return { success: `A new confirmation link is on its way to ${email}.`, email };
}

export async function signInWithGitHub(formData: FormData) {
  const next = safeRedirectPath(field(formData, "next"));
  if (!isSupabaseConfigured()) redirect("/login?error=oauth");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: callbackUrl(await siteOrigin(), next) },
  });

  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function requestPasswordReset(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = field(formData, "email").trim();
  const invalid = validateEmail(email);
  if (invalid) return { error: invalid, email };
  if (!isSupabaseConfigured()) return { ...NOT_CONFIGURED, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: callbackUrl(await siteOrigin(), "/reset-password"),
  });

  if (error) return { error: authErrorMessage(error), email };
  return {
    success: `If an account exists for ${email}, a reset link is on its way.`,
    email,
  };
}

export async function updatePassword(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const password = field(formData, "password");
  const confirm = field(formData, "confirmPassword");

  const invalid =
    validatePassword(password) ?? (password === confirm ? null : "The passwords don’t match.");
  if (invalid) return { error: invalid };
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) return { error: authErrorMessage(error) };
  return { success: "Your password has been updated. You’re signed in." };
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
