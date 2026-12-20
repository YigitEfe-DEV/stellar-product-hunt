import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { localeFromPath, localizePath } from "@/i18n/config";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// Landing point for GitHub OAuth, email confirmation and password recovery
// links. Supports both the PKCE `code` flow and `token_hash` email templates.
// Route Handlers cannot read the [lang] root param: the locale comes from
// the `next` path, which the auth actions build per locale ("/tr/...").
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeRedirectPath(searchParams.get("next"));
  const lang = localeFromPath(next);

  const failure = NextResponse.redirect(
    new URL(`${localizePath(lang, "/login")}?error=auth_callback`, request.url),
  );
  if (!isSupabaseConfigured() || searchParams.has("error")) return failure;

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    const target = type === "recovery" ? localizePath(lang, "/reset-password") : next;
    if (!error) return NextResponse.redirect(new URL(target, request.url));
  }

  return failure;
}
