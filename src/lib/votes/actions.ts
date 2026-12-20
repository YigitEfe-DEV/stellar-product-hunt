"use server";

import { updateTag } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type SetVoteResult =
  | { ok: true; voted: boolean; voteCount: number }
  | { ok: false; reason: "unconfigured" | "auth_required" | "invalid" | "failed" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isMissingTableError(code?: string) {
  return code === "PGRST205" || code === "42P01";
}

export async function setProjectVote(
  projectId: string,
  desiredVoted: boolean,
): Promise<SetVoteResult> {
  if (!UUID_RE.test(projectId) || typeof desiredVoted !== "boolean") {
    return { ok: false, reason: "invalid" };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, reason: "unconfigured" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, reason: "auth_required" };
  }

  if (desiredVoted) {
    const { error: insertError } = await supabase
      .from("project_votes")
      .insert({ project_id: projectId, user_id: user.id });

    if (insertError && insertError.code !== "23505") {
      if (isMissingTableError(insertError.code)) {
        return { ok: false, reason: "unconfigured" };
      }
      return { ok: false, reason: "failed" };
    }
  } else {
    const { error: deleteError } = await supabase
      .from("project_votes")
      .delete()
      .eq("project_id", projectId)
      .eq("user_id", user.id);

    if (deleteError) {
      if (isMissingTableError(deleteError.code)) {
        return { ok: false, reason: "unconfigured" };
      }
      return { ok: false, reason: "failed" };
    }
  }

  const { data: projectRow, error: countError } = await supabase
    .from("projects")
    .select("slug, vote_count")
    .eq("id", projectId)
    .maybeSingle();

  if (countError || !projectRow) {
    return { ok: false, reason: "failed" };
  }

  updateTag("projects");
  updateTag(`project:${projectRow.slug}`);

  return { ok: true, voted: desiredVoted, voteCount: projectRow.vote_count };
}
