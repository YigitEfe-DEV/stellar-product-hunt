import { seedProjects } from "./seed";
import type { Project } from "./types";

// Read access to projects. The app depends on this interface only; the seed
// implementation below is temporary. When the Supabase tables exist, add a
// `supabaseProjectRepository` with the same methods and switch `projects`.
export type ProjectRepository = {
  listProjects(): Promise<Project[]>;
  getProjectBySlug(slug: string): Promise<Project | null>;
  // Slugs already in use, for the submission form's availability hint.
  listSlugs(): Promise<string[]>;
};

export const seedProjectRepository: ProjectRepository = {
  async listProjects() {
    return seedProjects;
  },
  async getProjectBySlug(slug) {
    return seedProjects.find((project) => project.slug === slug) ?? null;
  },
  async listSlugs() {
    return seedProjects.map((project) => project.slug);
  },
};

export const projects: ProjectRepository = seedProjectRepository;

// Slugs the proxy can check without I/O, so an unknown project URL answers
// with a real 404 before the page starts streaming (a notFound() inside the
// page's Suspense boundary can only add noindex to a 200). Returns null once
// projects come from a database: the page's notFound() then handles it.
const seedSlugs = new Set(seedProjects.map((project) => project.slug));
export function knownProjectSlugs(): ReadonlySet<string> | null {
  return projects === seedProjectRepository ? seedSlugs : null;
}
