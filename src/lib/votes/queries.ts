import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type UserVoteState = {
  votedIds: string[];
  isAuthenticated: boolean;
  votingEnabled: boolean;
};

function isMissingTableError(code?: string) {
  return code === "PGRST205" || code === "42P01";
}

export async function getUserVotedProjectIds(): Promise<UserVoteState> {
  if (!isSupabaseConfigured()) {
    return { votedIds: [], isAuthenticated: false, votingEnabled: false };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { votedIds: [], isAuthenticated: false, votingEnabled: true };
    }

    const { data, error } = await supabase
      .from("project_votes")
      .select("project_id")
      .eq("user_id", user.id);

    if (error) {
      if (isMissingTableError(error.code)) {
        return { votedIds: [], isAuthenticated: true, votingEnabled: false };
      }
      return { votedIds: [], isAuthenticated: true, votingEnabled: true };
    }

    return {
      votedIds: (data ?? []).map((row) => row.project_id),
      isAuthenticated: true,
      votingEnabled: true,
    };
  } catch {
    return { votedIds: [], isAuthenticated: false, votingEnabled: false };
  }
}
