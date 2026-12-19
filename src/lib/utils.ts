import type { CategoryFilter, Project, SortOption } from "./types";

type ProjectQuery = {
  category: CategoryFilter;
  search: string;
  sort: SortOption;
};

function matchesSearch(project: Project, search: string) {
  const haystack = [project.name, project.description, ...project.tags].join(" ").toLowerCase();
  return haystack.includes(search.trim().toLowerCase());
}

export function filterAndSortProjects(projects: Project[], { category, search, sort }: ProjectQuery) {
  return projects
    .filter((project) => category === "All projects" || project.category === category)
    .filter((project) => matchesSearch(project, search))
    .sort((a, b) => (sort === "Newest" ? b.id - a.id : b.votes - a.votes));
}
