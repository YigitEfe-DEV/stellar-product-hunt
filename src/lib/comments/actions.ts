"use server";

import { updateTag } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { ProjectComment } from "./types";
import { validateCommentBody } from "./validation";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isMissingTableError(code?: string) {
  return code === "PGRST205" || code === "42P01";
}

type InsertedProfile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  is_ambassador?: boolean;
};

type InsertedCommentRow = {
  id: string;
  project_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  profiles: InsertedProfile | InsertedProfile[] | null;
};

export type CreateCommentResult =
  | { ok: true; comment: ProjectComment }
  | {
      ok: false;
      reason: "unconfigured" | "auth_required" | "invalid" | "empty" | "too_long" | "not_found" | "failed";
    };

export type DeleteCommentResult =
  | { ok: true }
  | { ok: false; reason: "unconfigured" | "auth_required" | "invalid" | "not_found" | "failed" };

export async function createComment(
  projectId: string,
  rawBody: string,
): Promise<CreateCommentResult> {
  if (typeof projectId !== "string" || typeof rawBody !== "string" || !UUID_RE.test(projectId)) {
    return { ok: false, reason: "invalid" };
  }

  const checked = validateCommentBody(rawBody);
  if (!checked.ok) {
    return { ok: false, reason: checked.error };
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

  const { data: projectRow, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError) {
    if (isMissingTableError(projectError.code)) {
      return { ok: false, reason: "unconfigured" };
    }
    return { ok: false, reason: "failed" };
  }
  if (!projectRow) {
    return { ok: false, reason: "not_found" };
  }

  const fullInsert = await supabase
    .from("project_comments")
    .insert({
      project_id: projectId,
      author_id: user.id,
      body: checked.body,
    })
    .select(
      "id, project_id, author_id, body, created_at, updated_at, profiles!project_comments_author_id_fkey (id, username, display_name, avatar_url, is_ambassador)",
    )
    .single();

  let row: InsertedCommentRow | null = fullInsert.data as unknown as InsertedCommentRow | null;
  let insertError = fullInsert.error;

  if (insertError?.code === "42703") {
    const basicInsert = await supabase
      .from("project_comments")
      .insert({
        project_id: projectId,
        author_id: user.id,
        body: checked.body,
      })
      .select(
        "id, project_id, author_id, body, created_at, updated_at, profiles!project_comments_author_id_fkey (id, username, display_name, avatar_url)",
      )
      .single();
    row = basicInsert.data as unknown as InsertedCommentRow | null;
    insertError = basicInsert.error;
  }

  if (insertError || !row) {
    if (isMissingTableError(insertError?.code)) {
      return { ok: false, reason: "unconfigured" };
    }
    return { ok: false, reason: "failed" };
  }

  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  if (!profile) {
    return { ok: false, reason: "failed" };
  }

  updateTag(`comments:${projectId}`);

  return {
    ok: true,
    comment: {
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
    },
  };
}

export async function deleteComment(commentId: string): Promise<DeleteCommentResult> {
  if (typeof commentId !== "string" || !UUID_RE.test(commentId)) {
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

  const { data: deleted, error } = await supabase
    .from("project_comments")
    .delete()
    .eq("id", commentId)
    .eq("author_id", user.id)
    .select("project_id");

  if (error) {
    if (isMissingTableError(error.code)) {
      return { ok: false, reason: "unconfigured" };
    }
    return { ok: false, reason: "failed" };
  }

  if (!deleted || deleted.length === 0) {
    return { ok: false, reason: "not_found" };
  }

  const projectId = deleted[0].project_id;
  updateTag(`comments:${projectId}`);

  return { ok: true };
}
