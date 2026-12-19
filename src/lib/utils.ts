import { projectCategories } from "./sample-projects";
import type { DiscoveryParams, Project, ProjectCategory, SortOption } from "./types";

export const defaultDiscoveryParams: DiscoveryParams = { category: null, sort: "top", search: "" };

type ParamReader = { get(name: string): string | null };

// Reads discovery state from the URL. Unknown values fall back to defaults.
export function parseDiscoveryParams(params: ParamReader): DiscoveryParams {
  const category = params.get("category");
  const sort = params.get("sort");
  return {
    category: projectCategories.includes(category as ProjectCategory)
      ? (category as ProjectCategory)
      : null,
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
  const haystack = [project.name, project.description, project.category, ...project.tags]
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
  const counts = new Map<ProjectCategory, number>();
  for (const project of projects) {
    counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
  }
  return counts;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
