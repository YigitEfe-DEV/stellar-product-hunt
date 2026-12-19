import { categoryFilters, sortOptions } from "@/lib/sample-projects";
import type { CategoryFilter, SortOption } from "@/lib/types";

type ProjectFiltersProps = {
  category: CategoryFilter;
  search: string;
  sort: SortOption;
  onCategoryChange: (category: CategoryFilter) => void;
  onSearchChange: (search: string) => void;
  onSortChange: (sort: SortOption) => void;
};

export function ProjectFilters({
  category,
  search,
  sort,
  onCategoryChange,
  onSearchChange,
  onSortChange,
}: ProjectFiltersProps) {
  return (
    <div className="toolbar">
      <div className="tabs">
        {categoryFilters.map((option) => (
          <button
            key={option}
            className={category === option ? "tab selected" : "tab"}
            aria-pressed={category === option}
            onClick={() => onCategoryChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="tools">
        <label className="search">
          <span>⌕</span>
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
          />
        </label>
        <select
          aria-label="Sort projects"
          value={sort}
          onChange={(event) => onSortChange(event.target.value as SortOption)}
        >
          {sortOptions.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
