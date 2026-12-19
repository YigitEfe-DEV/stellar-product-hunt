"use client";

import { useMemo, useState } from "react";
import { sampleProjects } from "@/lib/sample-projects";
import type { CategoryFilter, SortOption } from "@/lib/types";
import { filterAndSortProjects } from "@/lib/utils";
import { ProjectFilters } from "./ProjectFilters";
import { ProjectGrid } from "./ProjectGrid";

// Discovery state lives here. Votes are local to the browser session until
// the voting system is built on Supabase (Phase 6).
export function ProjectDiscovery() {
  const [projects, setProjects] = useState(sampleProjects);
  const [category, setCategory] = useState<CategoryFilter>("All projects");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("Trending");
  const [votedIds, setVotedIds] = useState<number[]>([]);

  const visibleProjects = useMemo(
    () => filterAndSortProjects(projects, { category, search, sort }),
    [projects, category, search, sort],
  );

  function handleVote(id: number) {
    if (votedIds.includes(id)) return;
    setVotedIds([...votedIds, id]);
    setProjects((current) =>
      current.map((project) =>
        project.id === id ? { ...project, votes: project.votes + 1 } : project,
      ),
    );
  }

  return (
    <>
      <ProjectFilters
        category={category}
        search={search}
        sort={sort}
        onCategoryChange={setCategory}
        onSearchChange={setSearch}
        onSortChange={setSort}
      />
      <ProjectGrid
        projects={visibleProjects}
        sort={sort}
        votedIds={votedIds}
        onVote={handleVote}
      />
    </>
  );
}
