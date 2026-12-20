import type {
  ProjectCategory,
  ProjectCategoryId,
  ProjectStatus,
  ProjectTechnology,
  StellarTechnologyId,
  SortOption,
} from "./types";

export const projectCategories: ProjectCategory[] = [
  { id: "defi", label: "DeFi" },
  { id: "payments", label: "Payments" },
  { id: "wallets", label: "Wallets" },
  { id: "developer-tools", label: "Developer tools" },
  { id: "infrastructure", label: "Infrastructure" },
  { id: "anchors-ramps", label: "Anchors & ramps" },
  { id: "real-world-assets", label: "Real-world assets" },
  { id: "gaming-nfts", label: "Gaming & NFTs" },
  { id: "social-community", label: "Social & community" },
  { id: "analytics", label: "Analytics" },
  { id: "education", label: "Education" },
];

export const projectStatuses: { id: ProjectStatus; label: string; description: string }[] = [
  { id: "building", label: "Building", description: "Idea or early prototype, not yet usable." },
  {
    id: "in-development",
    label: "In development",
    description: "Usable on testnet or in beta; still changing.",
  },
  { id: "live", label: "Live", description: "Available to users, on mainnet where relevant." },
];

export const stellarTechnologies: ProjectTechnology[] = [
  { id: "soroban", label: "Soroban", description: "Smart contracts on Stellar." },
  {
    id: "stellar-asset-contract",
    label: "Stellar Asset Contract",
    description: "Classic assets used from Soroban contracts.",
  },
  { id: "sdex", label: "Stellar DEX", description: "The built-in order book exchange." },
  { id: "liquidity-pools", label: "Liquidity pools", description: "Protocol-level AMM pools." },
  { id: "path-payments", label: "Path payments", description: "Cross-asset payments in one operation." },
  { id: "stellar-assets", label: "Stellar assets", description: "Issued assets and trustlines." },
  { id: "anchors-sep-24", label: "SEP-24 anchors", description: "Interactive deposits and withdrawals." },
  { id: "sep-10-auth", label: "SEP-10 auth", description: "Sign in with a Stellar account." },
  { id: "sep-31", label: "SEP-31", description: "Cross-border payments between anchors." },
  { id: "passkeys", label: "Passkeys", description: "Smart wallets secured by passkeys." },
  { id: "stellar-rpc", label: "Stellar RPC", description: "Soroban-era RPC for contract data." },
  { id: "horizon", label: "Horizon", description: "REST API for network history." },
  { id: "wallets-kit", label: "Stellar Wallets Kit", description: "Multi-wallet connection library." },
];

export const sortOptions: { value: SortOption; label: string }[] = [
  { value: "top", label: "Most upvoted" },
  { value: "name", label: "A–Z" },
];

const categoryById = new Map(projectCategories.map((category) => [category.id, category]));
const statusById = new Map(projectStatuses.map((status) => [status.id, status]));
const technologyById = new Map(stellarTechnologies.map((technology) => [technology.id, technology]));

export function categoryLabel(id: ProjectCategoryId) {
  return categoryById.get(id)?.label ?? id;
}

export function statusLabel(id: ProjectStatus) {
  return statusById.get(id)?.label ?? id;
}

export function statusDescription(id: ProjectStatus) {
  return statusById.get(id)?.description ?? "";
}

export function getTechnology(id: StellarTechnologyId) {
  return technologyById.get(id);
}

export function isCategoryId(value: unknown): value is ProjectCategoryId {
  return typeof value === "string" && categoryById.has(value as ProjectCategoryId);
}

export function isStatus(value: unknown): value is ProjectStatus {
  return typeof value === "string" && statusById.has(value as ProjectStatus);
}

export function isTechnologyId(value: unknown): value is StellarTechnologyId {
  return typeof value === "string" && technologyById.has(value as StellarTechnologyId);
}
