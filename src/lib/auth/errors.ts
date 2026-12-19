import type { AuthError } from "@supabase/supabase-js";

const messages: Record<string, string> = {
  invalid_credentials: "That email and password don’t match. Check them and try again.",
  email_not_confirmed: "Confirm your email address before logging in.",
  user_already_exists: "An account with this email already exists. Try logging in.",
  email_exists: "An account with this email already exists. Try logging in.",
  weak_password: "Choose a stronger password: at least 8 characters, mixing letters and numbers.",
  same_password: "Your new password must be different from your current one.",
  over_email_send_rate_limit: "Too many emails sent. Wait a few minutes and try again.",
  over_request_rate_limit: "Too many attempts. Wait a few minutes and try again.",
  signup_disabled: "New sign-ups are currently closed.",
  email_address_invalid: "Enter a valid email address.",
  otp_expired: "This link has expired. Request a new one.",
  provider_disabled: "This sign-in method isn’t enabled yet.",
  validation_failed: "Check the details you entered and try again.",
};

// Messages for ?error= codes set by our own redirects.
export const redirectErrorMessages: Record<string, string> = {
  auth_callback: "That link is invalid or has expired. Try again.",
  oauth: "GitHub sign-in couldn’t start. Try again in a moment.",
  session_expired: "Your reset link has expired. Request a new one below.",
};

export function authErrorMessage(error: AuthError) {
  return (error.code && messages[error.code]) || "We couldn’t complete that request. Check your connection and try again.";
}
