"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { seedProjects } from "@/lib/sample-projects";
import type { DiscoveryParams } from "@/lib/types";
import {
  countByCategory,
  defaultDiscoveryParams,
  discoveryQueryString,
  filterAndSortProjects,
  parseDiscoveryParams,
  pluralize,
} from "@/lib/utils";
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
  initialParams: DiscoveryParams;
  syncToUrl?: (params: DiscoveryParams) => void;
};

// Filters, search, sort and the result list. State starts from the URL and
// is written back with router.replace, so views can be shared.
function DiscoveryView({ initialParams, syncToUrl }: DiscoveryViewProps) {
  const [params, setParams] = useState(initialParams);
  const { votesFor } = useUpvotes();
  const debouncedParams = useDebounced(params, 250);

  useEffect(() => {
    syncToUrl?.(debouncedParams);
  }, [debouncedParams, syncToUrl]);

  const visible = useMemo(
    () => filterAndSortProjects(seedProjects, params, votesFor),
    [params, votesFor],
  );
  // Chip counts follow the search, so they never contradict the results.
  const searchMatches = useMemo(
    () => filterAndSortProjects(seedProjects, { ...params, category: null }, votesFor),
    [params, votesFor],
  );
  const categoryCounts = useMemo(() => countByCategory(searchMatches), [searchMatches]);

  const announced = useMemo(
    () => filterAndSortProjects(seedProjects, debouncedParams, votesFor).length,
    [debouncedParams, votesFor],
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

export function ProjectDiscovery() {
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

  return <DiscoveryView initialParams={initialParams} syncToUrl={syncToUrl} />;
}

// Server-rendered default view used as the Suspense fallback, so the full
// list is in the static HTML before the URL is read on the client.
export function ProjectDiscoveryFallback() {
  return <DiscoveryView initialParams={defaultDiscoveryParams} />;
}
