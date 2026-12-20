import { isSupabaseConfigured } from "@/lib/supabase/env";
import { seedProjects } from "./seed";

// Slugs the proxy can check without I/O, so an unknown project URL answers
// with a real 404 before the page starts streaming (a notFound() inside the
// page's Suspense boundary can only add noindex to a 200). Returns null when
// Supabase is configured because submitted projects live in the database and
// the page's notFound() handles unknown slugs.
const seedSlugs = new Set(seedProjects.map((project) => project.slug));

export function knownProjectSlugs(): ReadonlySet<string> | null {
  return isSupabaseConfigured() ? null : seedSlugs;
}
