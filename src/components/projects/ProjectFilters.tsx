"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { projectCategories, sortOptions } from "@/lib/sample-projects";
import type { DiscoveryParams, ProjectCategory, SortOption } from "@/lib/types";

type ProjectFiltersProps = {
  params: DiscoveryParams;
  categoryCounts: Map<ProjectCategory, number>;
  total: number;
  onCategoryChange: (category: ProjectCategory | null) => void;
  onSearchChange: (search: string) => void;
  onSortChange: (sort: SortOption) => void;
};

function isEditable(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export function ProjectFilters({
  params,
  categoryCounts,
  total,
  onCategoryChange,
  onSearchChange,
  onSortChange,
}: ProjectFiltersProps) {
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" focuses search, unless the user is typing or holding a modifier.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditable(event.target)) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  const chips: { value: ProjectCategory | null; label: string; count: number }[] = [
    { value: null, label: "All", count: total },
    ...projectCategories.map((category) => ({
      value: category,
      label: category,
      count: categoryCounts.get(category) ?? 0,
    })),
  ];

  return (
    <div className="toolbar">
      <div className="chips" role="group" aria-label="Filter by category">
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            className="chip"
            aria-pressed={params.category === chip.value}
            onClick={() => onCategoryChange(chip.value)}
          >
            {chip.label}
            <span className="chip-count">{chip.count}</span>
          </button>
        ))}
      </div>
      <div className="tools">
        <div className="search">
          <Icon name="search" />
          <input
            ref={searchRef}
            type="search"
            value={params.search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
            aria-keyshortcuts="/"
            maxLength={100}
          />
          {params.search ? (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => {
                onSearchChange("");
                searchRef.current?.focus();
              }}
            >
              <Icon name="close" size={14} />
            </button>
          ) : (
            <kbd className="search-hint" aria-hidden="true">
              /
            </kbd>
          )}
        </div>
        <label className="sort">
          <span className="visually-hidden">Sort projects</span>
          <select
            value={params.sort}
            onChange={(event) => onSortChange(event.target.value as SortOption)}
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Icon name="chevronDown" size={14} />
        </label>
      </div>
    </div>
  );
}
