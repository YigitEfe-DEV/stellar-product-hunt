import type { Dictionary } from "@/i18n/dictionaries/en";
import type { ProjectCategoryId, ProjectStatus, SortOption, StellarTechnologyId } from "./types";

// Catalog ids in display order. Labels and descriptions are UI copy and live
// in the dictionaries (dict.catalog), keyed by these ids.
export const projectCategoryIds: ProjectCategoryId[] = [
  "defi",
  "payments",
  "wallets",
  "developer-tools",
  "infrastructure",
  "anchors-ramps",
  "real-world-assets",
  "gaming-nfts",
  "social-community",
  "analytics",
  "education",
];

export const projectStatusIds: ProjectStatus[] = ["building", "in-development", "live"];

export const stellarTechnologyIds: StellarTechnologyId[] = [
  "soroban",
  "stellar-asset-contract",
  "sdex",
  "liquidity-pools",
  "path-payments",
  "stellar-assets",
  "anchors-sep-24",
  "sep-10-auth",
  "sep-31",
  "passkeys",
  "stellar-rpc",
  "horizon",
  "wallets-kit",
];

export const sortOptionIds: SortOption[] = ["trending", "top", "newest", "name"];

const categorySet = new Set<string>(projectCategoryIds);
const statusSet = new Set<string>(projectStatusIds);
const technologySet = new Set<string>(stellarTechnologyIds);

type CatalogCopy = Pick<Dictionary, "catalog">;

export function categoryLabel({ catalog }: CatalogCopy, id: ProjectCategoryId) {
  return catalog.categories[id] ?? id;
}

export function statusLabel({ catalog }: CatalogCopy, id: ProjectStatus) {
  return catalog.statuses[id]?.label ?? id;
}

export function statusDescription({ catalog }: CatalogCopy, id: ProjectStatus) {
  return catalog.statuses[id]?.description ?? "";
}

export function getTechnology({ catalog }: CatalogCopy, id: StellarTechnologyId) {
  const copy = catalog.technologies[id];
  return copy ? { id, ...copy } : undefined;
}

export function isCategoryId(value: unknown): value is ProjectCategoryId {
  return typeof value === "string" && categorySet.has(value);
}

export function isStatus(value: unknown): value is ProjectStatus {
  return typeof value === "string" && statusSet.has(value);
}

export function isTechnologyId(value: unknown): value is StellarTechnologyId {
  return typeof value === "string" && technologySet.has(value);
}
