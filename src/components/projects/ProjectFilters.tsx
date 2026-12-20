"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/i18n/client";
import { categoryLabel, projectCategoryIds, sortOptionIds } from "@/lib/projects/catalog";
import type { DiscoveryParams, ProjectCategoryId, SortOption } from "@/lib/projects/types";

type ProjectFiltersProps = {
  params: DiscoveryParams;
  categoryCounts: Map<ProjectCategoryId, number>;
  total: number;
  onCategoryChange: (category: ProjectCategoryId | null) => void;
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
  const { lang, dict } = useI18n();
  const copy = dict.discover;
  const sortLabels: Record<SortOption, string> = {
    trending: copy.sortTrending,
    top: copy.sortTop,
    newest: copy.sortNewest,
    name: copy.sortName,
  };
  const number = new Intl.NumberFormat(lang);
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

  // Only categories that have listings (or are selected) get a chip.
  const chips: { value: ProjectCategoryId | null; label: string; count: number }[] = [
    { value: null, label: copy.all, count: total },
    ...projectCategoryIds
      .map((id) => ({
        value: id,
        label: categoryLabel(dict, id),
        count: categoryCounts.get(id) ?? 0,
      }))
      .filter((chip) => chip.count > 0 || chip.value === params.category),
  ];

  return (
    <div className="toolbar">
      <div className="chips" role="group" aria-label={copy.filterLabel}>
        {chips.map((chip) => (
          <button
            key={chip.value ?? "all"}
            type="button"
            className="chip"
            aria-pressed={params.category === chip.value}
            onClick={() => onCategoryChange(chip.value)}
          >
            {chip.label}
            <span className="chip-count">{number.format(chip.count)}</span>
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
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchLabel}
            aria-keyshortcuts="/"
            maxLength={100}
          />
          {params.search ? (
            <button
              type="button"
              className="search-clear"
              aria-label={copy.clearSearch}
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
          <span className="visually-hidden">{copy.sortLabel}</span>
          <select
            value={params.sort}
            onChange={(event) => onSortChange(event.target.value as SortOption)}
          >
            {sortOptionIds.map((option) => (
              <option key={option} value={option}>
                {sortLabels[option]}
              </option>
            ))}
          </select>
          <Icon name="chevronDown" size={14} />
        </label>
      </div>
    </div>
  );
}
