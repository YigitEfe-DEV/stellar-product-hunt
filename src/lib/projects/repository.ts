import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import { mapProjectRow } from "./mapper";
import { seedProjects } from "./seed";
import type { Project } from "./types";

export { knownProjectSlugs } from "./known-slugs";

// Read access to projects. The app depends on this interface only. When
// Supabase is configured, submitted projects from Postgres are merged ahead of
// the seed listings (taking precedence if a slug ever overlaps). Seed listings
// also have ownerless "directory" rows in Postgres (directory_listings
// migration): their content stays in seed.ts, and the row adds the id and vote
// counts so they can be upvoted and discussed. Without Supabase, or before the
// migrations are applied, the seed listings keep the directory working.
export type ProjectRepository = {
  listProjects(): Promise<Project[]>;
  listSubmittedProjects(): Promise<Project[]>;
  getProjectBySlug(slug: string): Promise<Project | null>;
  listSlugs(): Promise<string[]>;
  listProjectsByOwner(ownerId: string): Promise<Project[]>;
};

// PostgREST / Postgres codes when the projects migration has not been applied yet.
function isMissingTableError(code?: string) {
  return code === "PGRST205" || code === "42P01";
}

async function fetchSubmittedProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");

  if (!isSupabaseConfigured()) return [];

  const supabase = createPublicClient();
  const [{ data, error }, recentResult] = await Promise.all([
    supabase.from("projects").select("*").order("created_at", { ascending: false }),
    supabase.rpc("get_recent_vote_counts", { window_days: 7 }),
  ]);

  if (error) {
    if (isMissingTableError(error.code)) return [];
    throw new Error(`Could not load projects: ${error.message}`);
  }

  const recentByProject = new Map<string, number>();
  if (!recentResult.error && Array.isArray(recentResult.data)) {
    for (const row of recentResult.data) {
      recentByProject.set(row.project_id, Number(row.recent_votes) || 0);
    }
  }

  return (data ?? []).map((row) => mapProjectRow(row, recentByProject.get(row.id) ?? 0));
}

async function fetchSubmittedProjectBySlug(slug: string): Promise<Project | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");
  cacheTag(`project:${slug}`);

  if (!isSupabaseConfigured()) return null;

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error.code)) return null;
    throw new Error(`Could not load project: ${error.message}`);
  }

  return data ? mapProjectRow(data) : null;
}

async function fetchProjectsByOwner(ownerId: string): Promise<Project[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");
  cacheTag(`owner-projects:${ownerId}`);

  if (!isSupabaseConfigured()) return [];

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingTableError(error.code)) return [];
    throw new Error(`Could not load builder projects: ${error.message}`);
  }

  return (data ?? []).map((row) => mapProjectRow(row));
}

export async function getDirectoryTimestamp(): Promise<number> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");
  return Date.now();
}

export const seedProjectRepository: ProjectRepository = {
  async listProjects() {
    return seedProjects;
  },
  async listSubmittedProjects() {
    return [];
  },
  async getProjectBySlug(slug) {
    return seedProjects.find((project) => project.slug === slug) ?? null;
  },
  async listSlugs() {
    return seedProjects.map((project) => project.slug);
  },
  async listProjectsByOwner() {
    return [];
  },
};

// A row without an owner is a directory row for a seed listing.
function isDirectoryRow(project: Project) {
  return !project.ownerId;
}

// Seed content with the directory row's id and vote counts.
function withDirectoryRow(seed: Project, row: Project | undefined): Project {
  if (!row) return seed;
  return { ...seed, id: row.id, voteCount: row.voteCount, recentVoteCount: row.recentVoteCount };
}

export const supabaseProjectRepository: ProjectRepository = {
  async listProjects() {
    const rows = await fetchSubmittedProjects();
    if (rows.length === 0) return seedProjects;
    const submitted = rows.filter((project) => !isDirectoryRow(project));
    const directory = new Map(
      rows.filter(isDirectoryRow).map((project) => [project.slug, project] as const),
    );
    const taken = new Set(submitted.map((project) => project.slug));
    return [
      ...submitted,
      ...seedProjects
        .filter((project) => !taken.has(project.slug))
        .map((project) => withDirectoryRow(project, directory.get(project.slug))),
    ];
  },
  async listSubmittedProjects() {
    const rows = await fetchSubmittedProjects();
    return rows.filter((project) => !isDirectoryRow(project));
  },
  async getProjectBySlug(slug) {
    const row = await fetchSubmittedProjectBySlug(slug);
    if (row && !isDirectoryRow(row)) return row;
    const seed = seedProjects.find((project) => project.slug === slug);
    // A directory row whose seed listing was removed has no content to show.
    return seed ? withDirectoryRow(seed, row ?? undefined) : null;
  },
  async listSlugs() {
    const all = await this.listProjects();
    return all.map((project) => project.slug);
  },
  async listProjectsByOwner(ownerId) {
    return fetchProjectsByOwner(ownerId);
  },
};

export const projects: ProjectRepository = supabaseProjectRepository;
