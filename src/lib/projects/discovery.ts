import { categoryLabel, isCategoryId, projectCategories } from "./catalog";
import type { DiscoveryParams, Project, ProjectCategoryId, SortOption } from "./types";

export const defaultDiscoveryParams: DiscoveryParams = { category: null, sort: "top", search: "" };

type ParamReader = { get(name: string): string | null };

// Reads discovery state from the URL. Unknown values fall back to defaults.
// Older links used category labels ("DeFi"); those still resolve.
export function parseDiscoveryParams(params: ParamReader): DiscoveryParams {
  const rawCategory = params.get("category");
  const byLabel = projectCategories.find((category) => category.label === rawCategory)?.id;
  const sort = params.get("sort");
  return {
    category: isCategoryId(rawCategory) ? rawCategory : (byLabel ?? null),
    sort: sort === "name" ? "name" : "top",
    search: params.get("q")?.slice(0, 100) ?? "",
  };
}

export function discoveryQueryString({ category, sort, search }: DiscoveryParams) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (sort !== "top") params.set("sort", sort);
  if (search.trim()) params.set("q", search.trim());
  const query = params.toString();
  return query ? `?${query}` : "";
}

function matchesSearch(project: Project, search: string) {
  const haystack = [
    project.name,
    project.shortDescription,
    categoryLabel(project.category),
    ...project.tags,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(search.trim().toLowerCase());
}

export function filterAndSortProjects(
  projects: Project[],
  { category, search, sort }: DiscoveryParams,
  votesFor: (slug: string) => number,
) {
  const byName = (a: Project, b: Project) => a.name.localeCompare(b.name);
  const compare: Record<SortOption, (a: Project, b: Project) => number> = {
    top: (a, b) => votesFor(b.slug) - votesFor(a.slug) || byName(a, b),
    name: byName,
  };

  return projects
    .filter((project) => !category || project.category === category)
    .filter((project) => matchesSearch(project, search))
    .sort(compare[sort]);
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
export function categoryHref(category: ProjectCategoryId) {
  return `/discover${discoveryQueryString({ ...defaultDiscoveryParams, category })}#discover`;
}
