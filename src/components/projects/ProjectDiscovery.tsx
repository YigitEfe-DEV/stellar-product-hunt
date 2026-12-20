"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  countByCategory,
  defaultDiscoveryParams,
  discoveryQueryString,
  filterAndSortProjects,
  parseDiscoveryParams,
} from "@/lib/projects/discovery";
import type { DiscoveryParams, Project } from "@/lib/projects/types";
import { pluralize } from "@/lib/utils";
import { useUpvotes } from "@/lib/votes";
import { ProjectFilters } from "./ProjectFilters";
import { ProjectList } from "./ProjectList";

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

type DiscoveryViewProps = {
  projects: Project[];
  initialParams: DiscoveryParams;
  syncToUrl?: (params: DiscoveryParams) => void;
};

// Filters, search, sort and the result list. State starts from the URL and
// is written back with router.replace, so views can be shared.
function DiscoveryView({ projects, initialParams, syncToUrl }: DiscoveryViewProps) {
  const [params, setParams] = useState(initialParams);
  const { votesFor } = useUpvotes();
  const debouncedParams = useDebounced(params, 250);

  useEffect(() => {
    syncToUrl?.(debouncedParams);
  }, [debouncedParams, syncToUrl]);

  const visible = useMemo(
    () => filterAndSortProjects(projects, params, votesFor),
    [projects, params, votesFor],
  );
  // Chip counts follow the search, so they never contradict the results.
  const searchMatches = useMemo(
    () => filterAndSortProjects(projects, { ...params, category: null }, votesFor),
    [projects, params, votesFor],
  );
  const categoryCounts = useMemo(() => countByCategory(searchMatches), [searchMatches]);

  const announced = useMemo(
    () => filterAndSortProjects(projects, debouncedParams, votesFor).length,
    [projects, debouncedParams, votesFor],
  );

  const update = (patch: Partial<DiscoveryParams>) => setParams((current) => ({ ...current, ...patch }));

  return (
    <>
      <ProjectFilters
        params={params}
        categoryCounts={categoryCounts}
        total={searchMatches.length}
        onCategoryChange={(category) => update({ category })}
        onSearchChange={(search) => update({ search })}
        onSortChange={(sort) => update({ sort })}
      />
      <p className="result-count" aria-live="polite">
        {pluralize(announced, "project")}
      </p>
      <ProjectList
        projects={visible}
        onClearFilters={() => setParams(defaultDiscoveryParams)}
      />
    </>
  );
}

export function ProjectDiscovery({ projects }: { projects: Project[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const initialParams = useMemo(() => parseDiscoveryParams(searchParams), [searchParams]);

  const syncToUrl = useMemo(
    () => (params: DiscoveryParams) => {
      const next = `${pathname}${discoveryQueryString(params)}`;
      const current = `${pathname}${searchParams.size ? `?${searchParams}` : ""}`;
      if (next !== current) router.replace(next, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return <DiscoveryView projects={projects} initialParams={initialParams} syncToUrl={syncToUrl} />;
}

// Server-rendered default view used as the Suspense fallback, so the full
// list is in the static HTML before the URL is read on the client.
export function ProjectDiscoveryFallback({ projects }: { projects: Project[] }) {
  return <DiscoveryView projects={projects} initialParams={defaultDiscoveryParams} />;
}
