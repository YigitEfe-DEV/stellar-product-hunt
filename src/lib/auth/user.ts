import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  // Null when the profile row is missing (migration not applied yet).
  username: string | null;
};

// The signed-in user for the current request, or null. Cached per request so
// several components can call it without repeating the check.
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  // Always render per request, even when Supabase isn't configured at build time.
  await connection();
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;

  const { claims } = data;
  const metadata = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === "string" && value ? value : null);

  // The profile is the source of truth for public identity; auth metadata
  // is the fallback until the profile exists.
  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, avatar_url")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    id: claims.sub,
    email: text(claims.email) ?? "",
    name:
      profile?.display_name ??
      text(metadata.full_name) ??
      text(metadata.name) ??
      text(metadata.user_name),
    avatarUrl: profile?.avatar_url ?? text(metadata.avatar_url),
    username: profile?.username ?? null,
  };
});
