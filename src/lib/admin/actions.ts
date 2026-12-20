"use server";

import { revalidatePath, updateTag } from "next/cache";
import { locales } from "@/i18n/config";
import { codePointLength } from "@/lib/ambassador/validation";
import { getCurrentUser, type SessionUser } from "@/lib/auth/user";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROJECT_MEDIA_BUCKET = "project-media";
const REVIEW_NOTES_MAX_LENGTH = 1000;

export type AdminActionError =
  | "unconfigured"
  | "forbidden"
  | "invalid"
  | "not_found"
  | "already_reviewed"
  | "migration_required"
  | "failed";

type AdminGuardResult =
  | { ok: true; user: SessionUser }
  | { ok: false; reason: "unconfigured" | "forbidden" };

async function requireAdmin(): Promise<AdminGuardResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, reason: "unconfigured" };
  }
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, reason: "forbidden" };
  }
  return { ok: true, user };
}

function sanitizeNotes(raw: unknown): string | null | "invalid" {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "string") return "invalid";
  const cleaned = raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

function extractOwnerStoragePath(url: string | null | undefined, ownerId: string): string | null {
  if (!url || !isSupabaseConfigured()) return null;
  try {
    const base = new URL(getSupabaseEnv().url).origin;
    const parsed = new URL(url);
    if (parsed.origin !== base) return null;
    const prefix = `/storage/v1/object/public/${PROJECT_MEDIA_BUCKET}/`;
    if (!parsed.pathname.startsWith(prefix)) return null;
    const objectPath = decodeURIComponent(parsed.pathname.slice(prefix.length));
    if (!objectPath.startsWith(`${ownerId}/`) || objectPath.includes("..")) return null;
    return objectPath;
  } catch {
    return null;
  }
}

async function removeStoragePathsBestEffort(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paths: string[],
) {
  if (paths.length === 0) return;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { error } = await supabase.storage.from(PROJECT_MEDIA_BUCKET).remove(paths);
    if (!error) return;
    if (attempt === 1) {
      console.error("[admin] failed to remove deleted project media:", paths, error.message);
    }
  }
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function revalidateAdminPaths(extraPaths: string[] = []) {
  for (const locale of locales) {
    revalidatePath(`/${locale}/admin`);
    for (const path of extraPaths) {
      revalidatePath(`/${locale}${path}`);
    }
  }
}

export type ReviewApplicationResult =
  | {
      ok: true;
      application: {
        id: string;
        userId: string;
        status: "approved" | "rejected";
        reviewedBy: string | null;
        reviewedAt: string | null;
        reviewerNotes: string | null;
        updatedAt: string;
        reviewerUsername: string | null;
        reviewerDisplayName: string | null;
      };
    }
  | { ok: false; reason: AdminActionError };

export async function reviewAmbassadorApplication(input: {
  applicationId: string;
  decision: "approved" | "rejected";
  reviewerNotes?: string;
}): Promise<ReviewApplicationResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;

  if (!input || typeof input !== "object") {
    return { ok: false, reason: "invalid" };
  }
  if (typeof input.applicationId !== "string" || !UUID_REGEX.test(input.applicationId)) {
    return { ok: false, reason: "invalid" };
  }
  if (input.decision !== "approved" && input.decision !== "rejected") {
    return { ok: false, reason: "invalid" };
  }

  const notes = sanitizeNotes(input.reviewerNotes);
  if (notes === "invalid" || (notes && codePointLength(notes) > REVIEW_NOTES_MAX_LENGTH)) {
    return { ok: false, reason: "invalid" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ambassador_applications")
    .update({
      status: input.decision,
      reviewer_notes: notes,
    })
    .eq("id", input.applicationId)
    .eq("status", "pending")
    .select(
      `
      id,
      user_id,
      status,
      reviewed_by,
      reviewed_at,
      reviewer_notes,
      updated_at,
      applicant:profiles!ambassador_applications_user_id_fkey(username)
    `,
    )
    .maybeSingle();

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return { ok: false, reason: "migration_required" };
    }
    if (error.code === "42501") {
      return { ok: false, reason: "forbidden" };
    }
    return { ok: false, reason: "failed" };
  }

  if (!data) {
    return { ok: false, reason: "already_reviewed" };
  }

  const applicant = unwrapSingle(data.applicant);
  const extraPaths = ["/ambassador"];
  if (applicant?.username) {
    extraPaths.push(`/u/${applicant.username}`);
  }
  if (input.decision === "approved") {
    updateTag("comments");
  }
  revalidateAdminPaths(extraPaths);

  return {
    ok: true,
    application: {
      id: data.id,
      userId: data.user_id,
      status: data.status === "approved" ? "approved" : "rejected",
      reviewedBy: data.reviewed_by,
      reviewedAt: data.reviewed_at,
      reviewerNotes: data.reviewer_notes,
      updatedAt: data.updated_at,
      reviewerUsername: guard.user.username,
      reviewerDisplayName: guard.user.name,
    },
  };
}

export type SetProjectFeaturedResult =
  | { ok: true; projectId: string; isFeatured: boolean }
  | { ok: false; reason: AdminActionError };

export async function setProjectFeatured(input: {
  projectId: string;
  featured: boolean;
}): Promise<SetProjectFeaturedResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;

  if (
    !input ||
    typeof input !== "object" ||
    typeof input.projectId !== "string" ||
    !UUID_REGEX.test(input.projectId) ||
    typeof input.featured !== "boolean"
  ) {
    return { ok: false, reason: "invalid" };
  }

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await supabase
    .from("projects")
    .select("id, slug, owner_id")
    .eq("id", input.projectId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, reason: fetchError ? "failed" : "not_found" };
  }

  const { data: updated, error } = await supabase.rpc("admin_set_project_featured", {
    target_project_id: existing.id,
    featured: input.featured,
  });

  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      return { ok: false, reason: "migration_required" };
    }
    if (error.code === "42501") {
      return { ok: false, reason: "forbidden" };
    }
    return { ok: false, reason: "failed" };
  }

  if (!updated) {
    return { ok: false, reason: "not_found" };
  }

  updateTag("projects");
  updateTag(`project:${existing.slug}`);
  if (existing.owner_id) updateTag(`owner-projects:${existing.owner_id}`);
  revalidateAdminPaths(["", "/discover", `/projects/${existing.slug}`]);

  return {
    ok: true,
    projectId: existing.id,
    isFeatured: input.featured,
  };
}

export type AdminDeleteResult =
  | { ok: true; id: string }
  | { ok: false; reason: AdminActionError };

export async function adminDeleteProject(input: {
  projectId: string;
}): Promise<AdminDeleteResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;

  if (
    !input ||
    typeof input !== "object" ||
    typeof input.projectId !== "string" ||
    !UUID_REGEX.test(input.projectId)
  ) {
    return { ok: false, reason: "invalid" };
  }

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await supabase
    .from("projects")
    .select(
      `
      id,
      owner_id,
      slug,
      logo_url,
      cover_url,
      owner:profiles!projects_owner_id_fkey(username)
    `,
    )
    .eq("id", input.projectId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, reason: fetchError ? "failed" : "not_found" };
  }

  // Delete the database row first so a DB or RLS failure never leaves a live
  // listing pointing at removed storage images.
  const { data: deleted, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", existing.id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "42501") {
      return { ok: false, reason: "forbidden" };
    }
    return { ok: false, reason: "failed" };
  }

  if (!deleted) {
    // RLS DELETE silently matches 0 rows if the Phase 9 admin delete policy has
    // not been applied yet on a project owned by another user.
    return {
      ok: false,
      reason: existing.owner_id !== guard.user.id ? "migration_required" : "not_found",
    };
  }

  // Directory (seed) listings have no owner and no uploaded media.
  const ownerId = existing.owner_id;
  const mediaPaths = ownerId
    ? [
        extractOwnerStoragePath(existing.logo_url, ownerId),
        extractOwnerStoragePath(existing.cover_url, ownerId),
      ].filter((value): value is string => Boolean(value))
    : [];

  await removeStoragePathsBestEffort(supabase, mediaPaths);

  const owner = unwrapSingle(existing.owner);
  updateTag("projects");
  updateTag(`project:${existing.slug}`);
  if (ownerId) updateTag(`owner-projects:${ownerId}`);
  updateTag(`comments:${existing.id}`);

  const extraPaths = ["", "/discover", "/submit", `/projects/${existing.slug}`];
  if (owner?.username) {
    extraPaths.push(`/u/${owner.username}`);
  }
  revalidateAdminPaths(extraPaths);
  revalidatePath("/sitemap.xml");

  return { ok: true, id: existing.id };
}

export async function adminDeleteComment(input: {
  commentId: string;
}): Promise<AdminDeleteResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;

  if (
    !input ||
    typeof input !== "object" ||
    typeof input.commentId !== "string" ||
    !UUID_REGEX.test(input.commentId)
  ) {
    return { ok: false, reason: "invalid" };
  }

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await supabase
    .from("project_comments")
    .select(
      `
      id,
      project_id,
      author_id,
      project:projects!project_comments_project_id_fkey(slug)
    `,
    )
    .eq("id", input.commentId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, reason: fetchError ? "failed" : "not_found" };
  }

  const { data: deleted, error } = await supabase
    .from("project_comments")
    .delete()
    .eq("id", existing.id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "42501") {
      return { ok: false, reason: "forbidden" };
    }
    return { ok: false, reason: "failed" };
  }

  if (!deleted) {
    return {
      ok: false,
      reason: existing.author_id !== guard.user.id ? "migration_required" : "not_found",
    };
  }

  const project = unwrapSingle(existing.project);
  updateTag(`comments:${existing.project_id}`);
  revalidateAdminPaths(project?.slug ? [`/projects/${project.slug}`] : []);

  return { ok: true, id: existing.id };
}

export type SetMemberAmbassadorResult =
  | { ok: true; userId: string; isAmbassador: boolean }
  | { ok: false; reason: AdminActionError };

export async function setMemberAmbassadorStatus(input: {
  userId: string;
  isAmbassador: boolean;
}): Promise<SetMemberAmbassadorResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;

  if (
    !input ||
    typeof input !== "object" ||
    typeof input.userId !== "string" ||
    !UUID_REGEX.test(input.userId) ||
    typeof input.isAmbassador !== "boolean"
  ) {
    return { ok: false, reason: "invalid" };
  }

  const supabase = await createClient();
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("id", input.userId)
    .maybeSingle();

  if (fetchError || !profile) {
    return { ok: false, reason: fetchError ? "failed" : "not_found" };
  }

  const { data: updated, error } = await supabase.rpc("admin_set_ambassador_status", {
    target_user_id: profile.id,
    ambassador: input.isAmbassador,
  });

  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") {
      return { ok: false, reason: "migration_required" };
    }
    if (error.code === "42501") {
      return { ok: false, reason: "forbidden" };
    }
    return { ok: false, reason: "failed" };
  }

  if (!updated) {
    return { ok: false, reason: "not_found" };
  }

  updateTag("comments");
  revalidateAdminPaths(["/ambassador", `/u/${profile.username}`]);

  return {
    ok: true,
    userId: profile.id,
    isAmbassador: input.isAmbassador,
  };
}
