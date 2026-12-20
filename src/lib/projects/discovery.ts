import { localizePath, type Locale } from "@/i18n/config";
import { isCategoryId } from "./catalog";
import { slugify } from "./slug";
import type { DiscoveryParams, Project, ProjectCategoryId, SortOption } from "./types";

// The directory opens as a leaderboard: most upvoted first.
export const defaultDiscoveryParams: DiscoveryParams = {
  category: null,
  sort: "top",
  search: "",
};

type ParamReader = { get(name: string): string | null };

const validSorts = new Set<SortOption>(["trending", "top", "newest", "name"]);

// Reads discovery state from the URL. Unknown values fall back to defaults.
// Older links used English category labels ("DeFi", "Anchors & ramps");
// every old label slugifies to its id, so those still resolve.
export function parseDiscoveryParams(params: ParamReader): DiscoveryParams {
  const rawCategory = params.get("category");
  const byLabel = rawCategory ? slugify(rawCategory) : null;
  const rawSort = params.get("sort");
  const sort: SortOption =
    rawSort && validSorts.has(rawSort as SortOption)
      ? (rawSort as SortOption)
      : defaultDiscoveryParams.sort;
  return {
    category: isCategoryId(rawCategory) ? rawCategory : isCategoryId(byLabel) ? byLabel : null,
    sort,
    search: params.get("q")?.slice(0, 100) ?? "",
  };
}

export function discoveryQueryString({ category, sort, search }: DiscoveryParams) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (sort !== defaultDiscoveryParams.sort) params.set("sort", sort);
  if (search.trim()) params.set("q", search.trim());
  const query = params.toString();
  return query ? `?${query}` : "";
}

type SearchOptions = {
  lang: Locale;
  // Localized category name, so "Cüzdanlar" finds wallets on /tr.
  categoryLabel: (id: ProjectCategoryId) => string;
};

function matchesSearch(project: Project, search: string, { lang, categoryLabel }: SearchOptions) {
  const haystack = [
    project.name,
    project.shortDescription,
    categoryLabel(project.category),
    ...project.tags,
  ]
    .join(" ")
    .toLocaleLowerCase(lang);
  return haystack.includes(search.trim().toLocaleLowerCase(lang));
}

// Trending ranking inputs:
//   - recentVotes: upvotes cast in the last 7 days (weighted 2x for momentum)
//   - totalVotes: all-time live upvotes (including any optimistic local delta)
//   - ageDays: days since createdAt (gentle decay so newer launches can surface)
// Projects with zero votes score 0 and fall back to newest / alphabetical order.
export function trendingScore(project: Project, liveVotes: number, nowMs = Date.now()) {
  if (liveVotes <= 0) return 0;
  const baseVotes = project.voteCount ?? 0;
  const delta = liveVotes - baseVotes;
  const recentVotes = Math.max(0, (project.recentVoteCount ?? 0) + delta);
  const createdMs = project.createdAt ? Date.parse(project.createdAt) : Number.NaN;
  const ageDays = Number.isFinite(createdMs) ? Math.max(0, (nowMs - createdMs) / 86_400_000) : 30;
  return (recentVotes * 2 + liveVotes) / Math.pow(ageDays + 2, 1.2);
}

function createdTimestamp(project: Project) {
  if (!project.createdAt) return 0;
  const parsed = Date.parse(project.createdAt);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function filterAndSortProjects(
  projects: Project[],
  { category, search, sort }: DiscoveryParams,
  votesFor: (project: Project) => number,
  options: SearchOptions,
  nowMs = Date.now(),
) {
  const byName = (a: Project, b: Project) => a.name.localeCompare(b.name, options.lang);
  const byNewest = (a: Project, b: Project) =>
    createdTimestamp(b) - createdTimestamp(a) || byName(a, b);
  const byTop = (a: Project, b: Project) =>
    votesFor(b) - votesFor(a) || byNewest(a, b);
  const byTrending = (a: Project, b: Project) =>
    trendingScore(b, votesFor(b), nowMs) - trendingScore(a, votesFor(a), nowMs) ||
    byTop(a, b);

  const compare: Record<SortOption, (a: Project, b: Project) => number> = {
    trending: byTrending,
    top: byTop,
    newest: byNewest,
    name: byName,
  };

  return projects
    .filter((project) => !category || project.category === category)
    .filter((project) => matchesSearch(project, search, options))
    .sort(compare[sort]);
}

// Leaderboard position by total upvotes across the whole directory, so a
// project keeps its rank while the list is filtered. Ties share a rank
// (1, 2, 2, 4). Projects without upvotes are not ranked: a rank among zeros
// would mean nothing.
export function leaderboardRanks(projects: Project[], votesFor: (project: Project) => number) {
  const ranks = new Map<string, number>();
  const counted = projects
    .map((project) => ({ slug: project.slug, votes: votesFor(project) }))
    .filter((entry) => entry.votes > 0)
    .sort((a, b) => b.votes - a.votes);
  counted.forEach((entry, index) => {
    const previous = counted[index - 1];
    ranks.set(
      entry.slug,
      previous && previous.votes === entry.votes ? ranks.get(previous.slug)! : index + 1,
    );
  });
  return ranks;
}

export function featuredProjects(projects: Project[], lang: Locale = "en") {
  return projects
    .filter((project) => project.isFeatured)
    .sort(
      (a, b) =>
        (b.voteCount ?? 0) - (a.voteCount ?? 0) ||
        createdTimestamp(b) - createdTimestamp(a) ||
        a.name.localeCompare(b.name, lang),
    );
}

export function countByCategory(projects: Project[]) {
  const counts = new Map<ProjectCategoryId, number>();
  for (const project of projects) {
    counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
  }
  return counts;
}

// Other projects in the same category, A–Z, for the "More in" block on a
// project page. Sorted by name, not votes: votes live in the browser and
// the project page is prerendered.
export function relatedProjects(projects: Project[], project: Project, limit = 3) {
  return projects
    .filter((other) => other.category === project.category && other.slug !== project.slug)
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, limit);
}

// Discover filtered to one category, scrolled to the list (below the hero).
export function categoryHref(lang: Locale, category: ProjectCategoryId) {
  return localizePath(
    lang,
    `/discover${discoveryQueryString({ ...defaultDiscoveryParams, category })}#discover`,
  );
}
