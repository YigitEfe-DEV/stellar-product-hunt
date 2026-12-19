import "server-only";

import { cache } from "react";
import type { Profile } from "@/lib/supabase/database.types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// Public profile by username, or null. Readable by anyone through the
// "Profiles are publicly readable" RLS policy. Cached per request so the
// page and its metadata share one query.
export const getProfileByUsername = cache(async (username: string): Promise<Profile | null> => {
  if (!isSupabaseConfigured() || !/^[a-z0-9_-]{3,30}$/.test(username)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle();

  if (error) throw new Error(`Could not load profile: ${error.message}`);
  return data;
});
