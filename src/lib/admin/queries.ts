import "server-only";

import { getCurrentUser } from "@/lib/auth/user";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type {
  AdminApplication,
  AdminComment,
  AdminDashboardData,
  AdminMember,
  AdminProject,
} from "./types";

function isSchemaMissingError(code?: string) {
  return code === "PGRST205" || code === "42P01" || code === "42703";
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

const APPLICATION_SELECT = `
  id,
  user_id,
  status,
  contribution_summary,
  proof_url,
  stellar_profile_url,
  region,
  reviewed_by,
  reviewed_at,
  reviewer_notes,
  created_at,
  updated_at,
  applicant:profiles!ambassador_applications_user_id_fkey(username, display_name, avatar_url),
  reviewer:profiles!ambassador_applications_reviewed_by_fkey(username, display_name)
`;

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  // Call getCurrentUser() first so connection() runs before reading env vars.
  const user = await getCurrentUser();
  if (!isSupabaseConfigured() || !user || user.role !== "admin") {
    return {
      available: false,
      applications: [],
      projects: [],
      comments: [],
      members: [],
    };
  }

  const supabase = await createClient();

  const [pendingAppsRes, reviewedAppsRes, projectsRes, commentsRes, membersRes] =
    await Promise.all([
      supabase
        .from("ambassador_applications")
        .select(APPLICATION_SELECT)
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(100),
      supabase
        .from("ambassador_applications")
        .select(APPLICATION_SELECT)
        .neq("status", "pending")
        .order("reviewed_at", { ascending: false })
        .limit(100),
      supabase
        .from("projects")
        .select(
          `
          id,
          slug,
          name,
          category,
          status,
          is_featured,
          vote_count,
          created_at,
          owner_id,
          owner:profiles!projects_owner_id_fkey(username, display_name)
        `,
        )
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("project_comments")
        .select(
          `
          id,
          project_id,
          author_id,
          body,
          created_at,
          project:projects!project_comments_project_id_fkey(slug, name),
          author:profiles!project_comments_author_id_fkey(username, display_name, is_ambassador)
        `,
        )
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(100),
      supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url, role, is_ambassador, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

  const errors = [
    pendingAppsRes.error,
    reviewedAppsRes.error,
    projectsRes.error,
    commentsRes.error,
    membersRes.error,
  ].filter(Boolean);
  if (errors.some((err) => isSchemaMissingError(err?.code))) {
    return {
      available: false,
      applications: [],
      projects: [],
      comments: [],
      members: [],
    };
  }

  const hasTransientError = errors.length > 0;

  const mapApplication = (
    row: NonNullable<typeof pendingAppsRes.data>[number],
  ): AdminApplication => {
    const applicant = unwrapSingle(row.applicant);
    const reviewer = unwrapSingle(row.reviewer);
    return {
      id: row.id,
      userId: row.user_id,
      status: row.status,
      contributionSummary: row.contribution_summary,
      proofUrl: row.proof_url,
      stellarProfileUrl: row.stellar_profile_url,
      region: row.region,
      reviewedBy: row.reviewed_by,
      reviewedAt: row.reviewed_at,
      reviewerNotes: row.reviewer_notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      applicant: {
        username: applicant?.username ?? "unknown",
        displayName: applicant?.display_name ?? null,
        avatarUrl: applicant?.avatar_url ?? null,
      },
      reviewer: reviewer
        ? {
            username: reviewer.username,
            displayName: reviewer.display_name,
          }
        : null,
    };
  };

  const applications: AdminApplication[] = [
    ...(pendingAppsRes.data ?? []).map(mapApplication),
    ...(reviewedAppsRes.data ?? []).map(mapApplication),
  ];

  const projects: AdminProject[] = (projectsRes.data ?? []).map((row) => {
    const owner = unwrapSingle(row.owner);
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.category,
      status: row.status,
      isFeatured: row.is_featured,
      voteCount: row.vote_count,
      createdAt: row.created_at,
      ownerId: row.owner_id,
      ownerUsername: owner?.username ?? null,
      ownerDisplayName: owner?.display_name ?? null,
    };
  });

  const comments: AdminComment[] = (commentsRes.data ?? []).map((row) => {
    const project = unwrapSingle(row.project);
    const author = unwrapSingle(row.author);
    return {
      id: row.id,
      projectId: row.project_id,
      projectSlug: project?.slug ?? null,
      projectName: project?.name ?? null,
      authorId: row.author_id,
      authorUsername: author?.username ?? null,
      authorDisplayName: author?.display_name ?? null,
      authorIsAmbassador: Boolean(author?.is_ambassador),
      body: row.body,
      createdAt: row.created_at,
    };
  });

  const members: AdminMember[] = (membersRes.data ?? []).map((row) => ({
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    role: row.role === "admin" ? "admin" : "member",
    isAmbassador: Boolean(row.is_ambassador),
    createdAt: row.created_at,
  }));

  return {
    available: true,
    error: hasTransientError || undefined,
    applications,
    projects,
    comments,
    members,
  };
}
