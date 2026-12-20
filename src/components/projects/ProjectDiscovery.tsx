"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  countByCategory,
  defaultDiscoveryParams,
  discoveryQueryString,
  filterAndSortProjects,
  leaderboardRanks,
  parseDiscoveryParams,
} from "@/lib/projects/discovery";
import { useI18n } from "@/i18n/client";
import { plural } from "@/i18n/format";
import { categoryLabel } from "@/lib/projects/catalog";
import type { DiscoveryParams, Project, ProjectCategoryId } from "@/lib/projects/types";
import { useUpvotes } from "@/lib/votes/client";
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
  nowMs: number;
  initialParams: DiscoveryParams;
  syncToUrl?: (params: DiscoveryParams) => void;
};

// Filters, search, sort and the result list. State starts from the URL and
// is written back with router.replace, so views can be shared.
function DiscoveryView({ projects, nowMs, initialParams, syncToUrl }: DiscoveryViewProps) {
  const { lang, dict } = useI18n();
  const [params, setParams] = useState(initialParams);
  const { votesFor } = useUpvotes();
  const debouncedParams = useDebounced(params, 250);
  const search = useMemo(
    () => ({ lang, categoryLabel: (id: ProjectCategoryId) => categoryLabel(dict, id) }),
    [lang, dict],
  );

  useEffect(() => {
    syncToUrl?.(debouncedParams);
  }, [debouncedParams, syncToUrl]);

  const visible = useMemo(
    () => filterAndSortProjects(projects, params, votesFor, search, nowMs),
    [projects, params, votesFor, search, nowMs],
  );
  // Chip counts follow the search, so they never contradict the results.
  const searchMatches = useMemo(
    () => filterAndSortProjects(projects, { ...params, category: null }, votesFor, search, nowMs),
    [projects, params, votesFor, search, nowMs],
  );
  const categoryCounts = useMemo(() => countByCategory(searchMatches), [searchMatches]);
  const ranks = useMemo(() => leaderboardRanks(projects, votesFor), [projects, votesFor]);

  const announced = useMemo(
    () => filterAndSortProjects(projects, debouncedParams, votesFor, search, nowMs).length,
    [projects, debouncedParams, votesFor, search, nowMs],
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
        {plural(lang, announced, dict.discover.resultCount)}
      </p>
      <ProjectList
        projects={visible}
        ranks={ranks}
        onClearFilters={() => setParams(defaultDiscoveryParams)}
      />
    </>
  );
}

export function ProjectDiscovery({ projects, nowMs }: { projects: Project[]; nowMs: number }) {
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

  return (
    <DiscoveryView
      projects={projects}
      nowMs={nowMs}
      initialParams={initialParams}
      syncToUrl={syncToUrl}
    />
  );
}

// Server-rendered default view used as the Suspense fallback, so the full
// list is in the static HTML before the URL is read on the client.
export function ProjectDiscoveryFallback({ projects, nowMs }: { projects: Project[]; nowMs: number }) {
  return <DiscoveryView projects={projects} nowMs={nowMs} initialParams={defaultDiscoveryParams} />;
}
