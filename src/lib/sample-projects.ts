import type { Project, ProjectCategory, SortOption } from "./types";

// Seed listings: well-known Stellar projects, described from their public
// positioning and linked to their official sites. They keep the directory
// useful until teams submit their own listings (Phase 4). Upvotes are not
// stored here: every project starts at zero.
export const seedProjects: Project[] = [
  {
    slug: "blend",
    name: "Blend",
    category: "DeFi",
    description: "Liquidity protocol for creating and using isolated lending pools on Stellar.",
    stage: "Mainnet",
    website: "https://www.blend.capital",
    tags: ["Lending", "Soroban"],
  },
  {
    slug: "aquarius",
    name: "Aquarius",
    category: "DeFi",
    description: "Liquidity layer for Stellar with AMM pools and rewards voted on by AQUA holders.",
    stage: "Mainnet",
    website: "https://aqua.network",
    tags: ["AMM", "Governance"],
  },
  {
    slug: "stellarx",
    name: "StellarX",
    category: "DeFi",
    description: "Trading interface for the Stellar decentralized exchange.",
    stage: "Mainnet",
    website: "https://www.stellarx.com",
    tags: ["Trading", "SDEX"],
  },
  {
    slug: "lobstr",
    name: "LOBSTR",
    category: "Wallets",
    description: "Mobile and web wallet for holding, sending and trading Stellar assets.",
    stage: "Mainnet",
    website: "https://lobstr.co",
    tags: ["Mobile", "Web"],
  },
  {
    slug: "freighter",
    name: "Freighter",
    category: "Wallets",
    description: "Browser extension wallet for Stellar accounts and Soroban dapps.",
    stage: "Mainnet",
    website: "https://www.freighter.app",
    tags: ["Browser extension", "Soroban"],
  },
  {
    slug: "stellar-laboratory",
    name: "Stellar Laboratory",
    category: "Developer tools",
    description: "Web tool for building, signing and submitting Stellar transactions.",
    website: "https://lab.stellar.org",
    tags: ["Transactions", "Testnet"],
  },
  {
    slug: "stellarexpert",
    name: "StellarExpert",
    category: "Developer tools",
    description: "Block explorer and analytics for Stellar accounts, assets and contracts.",
    website: "https://stellar.expert",
    tags: ["Explorer", "Analytics"],
  },
];

export const projectCategories: ProjectCategory[] = ["DeFi", "Wallets", "Developer tools"];

export const sortOptions: { value: SortOption; label: string }[] = [
  { value: "top", label: "Most upvoted" },
  { value: "name", label: "A–Z" },
];

export function getProjectBySlug(slug: string) {
  return seedProjects.find((project) => project.slug === slug) ?? null;
}
