import type { Json, ProjectRow } from "@/lib/supabase/database.types";
import { isCategoryId, isStatus, isTechnologyId } from "./catalog";
import type { Project, ProjectTeamMember } from "./types";

function parseTeam(raw: Json): ProjectTeamMember[] {
  if (!Array.isArray(raw)) return [];
  const members: ProjectTeamMember[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const record = item as Record<string, Json | undefined>;
    if (typeof record.name !== "string" || !record.name.trim()) continue;
    members.push({
      name: record.name.trim(),
      role: typeof record.role === "string" && record.role.trim() ? record.role.trim() : undefined,
      username:
        typeof record.username === "string" && record.username.trim()
          ? record.username.trim().toLowerCase()
          : undefined,
      url: typeof record.url === "string" && record.url.trim() ? record.url.trim() : undefined,
    });
  }
  return members;
}

export function mapProjectRow(row: ProjectRow, recentVoteCount = 0): Project {
  const category = isCategoryId(row.category) ? row.category : "developer-tools";
  const status = isStatus(row.status) ? row.status : "building";
  const stellarTechnologies = (row.stellar_technologies ?? []).filter(isTechnologyId);

  return {
    id: row.id,
    ownerId: row.owner_id ?? undefined,
    slug: row.slug,
    name: row.name,
    shortDescription: row.short_description,
    description: row.description ?? undefined,
    logo: row.logo_url
      ? {
          src: row.logo_url,
          alt: row.logo_alt ?? `${row.name} logo`,
        }
      : undefined,
    cover: row.cover_url
      ? {
          src: row.cover_url,
          alt: row.cover_alt ?? `${row.name} cover`,
        }
      : undefined,
    category,
    status,
    tags: row.tags ?? [],
    stellarTechnologies,
    links: {
      website: row.website_url ?? undefined,
      github: row.github_url ?? undefined,
      demo: row.demo_url ?? undefined,
    },
    team: parseTeam(row.team),
    source: "submitted",
    isFeatured: row.is_featured,
    voteCount: row.vote_count ?? 0,
    recentVoteCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
