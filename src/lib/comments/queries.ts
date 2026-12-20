import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { ProjectComment } from "./types";

function isMissingTableError(code?: string) {
  return code === "PGRST205" || code === "42P01";
}

type JoinedCommentRow = {
  id: string;
  project_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  profiles:
    | {
        id: string;
        username: string;
        display_name: string | null;
        avatar_url: string | null;
      }
    | {
        id: string;
        username: string;
        display_name: string | null;
        avatar_url: string | null;
      }[]
    | null;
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
  const { data, error } = await supabase
    .from("project_comments")
    .select(
      "id, project_id, author_id, body, created_at, updated_at, profiles!project_comments_author_id_fkey (id, username, display_name, avatar_url)",
    )
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100);

  if (error) {
    if (isMissingTableError(error.code)) return [];
    throw new Error(`Could not load project comments: ${error.message}`);
  }

  return ((data ?? []) as unknown as JoinedCommentRow[])
    .map(mapComment)
    .filter((item): item is ProjectComment => item !== null);
}
