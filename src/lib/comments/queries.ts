import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { ProjectComment } from "./types";

function isMissingTableError(code?: string) {
  return code === "PGRST205" || code === "42P01";
}

type JoinedProfile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  is_ambassador?: boolean;
};

type JoinedCommentRow = {
  id: string;
  project_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  profiles: JoinedProfile | JoinedProfile[] | null;
};

function mapComment(row: JoinedCommentRow): ProjectComment | null {
  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  if (!profile) return null;
  return {
    id: row.id,
    projectId: row.project_id,
    authorId: row.author_id,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author: {
      id: profile.id,
      username: profile.username,
      displayName: profile.display_name,
      avatarUrl: profile.avatar_url,
      isAmbassador: Boolean(profile.is_ambassador),
    },
  };
}

export async function listProjectComments(projectId: string): Promise<ProjectComment[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("comments");
  cacheTag(`comments:${projectId}`);

  if (!isSupabaseConfigured()) return [];

  const supabase = createPublicClient();
  const fullResult = await supabase
    .from("project_comments")
    .select(
      "id, project_id, author_id, body, created_at, updated_at, profiles!project_comments_author_id_fkey (id, username, display_name, avatar_url, is_ambassador)",
    )
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100);

  let rows: JoinedCommentRow[] = (fullResult.data ?? []) as unknown as JoinedCommentRow[];
  let queryError = fullResult.error;

  // Fall back gracefully if the Phase 8 is_ambassador column isn't migrated yet.
  if (queryError?.code === "42703") {
    const basicResult = await supabase
      .from("project_comments")
      .select(
        "id, project_id, author_id, body, created_at, updated_at, profiles!project_comments_author_id_fkey (id, username, display_name, avatar_url)",
      )
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(100);
    rows = (basicResult.data ?? []) as unknown as JoinedCommentRow[];
    queryError = basicResult.error;
  }

  if (queryError) {
    if (isMissingTableError(queryError.code)) return [];
    throw new Error(`Could not load project comments: ${queryError.message}`);
  }

  return rows.map(mapComment).filter((item): item is ProjectComment => item !== null);
}
