import type { CategoryFilter, Project, SortOption } from "./types";

// Sample data for the discovery page until projects are stored in Supabase.
export const sampleProjects: Project[] = [
  {
    id: 1,
    name: "Blend",
    symbol: "B",
    category: "DeFi",
    description: "A lending protocol making access to liquidity simple across the Stellar network.",
    votes: 248,
    accent: "gold",
    tags: ["Lending", "Soroban"],
  },
  {
    id: 2,
    name: "StellarX",
    symbol: "X",
    category: "Wallets",
    description: "Your everyday wallet for moving money across borders, instantly.",
    votes: 186,
    accent: "blue",
    tags: ["Payments", "Open source"],
  },
  {
    id: 3,
    name: "Soroban",
    symbol: "S",
    category: "Developer tools",
    description: "Build smart contracts on Stellar with a powerful, familiar toolkit.",
    votes: 164,
    accent: "violet",
    tags: ["Smart contracts", "SDK"],
  },
  {
    id: 4,
    name: "Beans App",
    symbol: "b",
    category: "Payments",
    description: "Send and receive dollars with the people who matter, wherever they are.",
    votes: 129,
    accent: "green",
    tags: ["Remittances", "USDC"],
  },
  {
    id: 5,
    name: "Stellar Atlas",
    symbol: "A",
    category: "Developer tools",
    description: "An explorer for the projects, people, and protocols shaping Stellar.",
    votes: 97,
    accent: "pink",
    tags: ["Analytics", "Community"],
  },
  {
    id: 6,
    name: "Aqua",
    symbol: "≈",
    category: "DeFi",
    description: "A community-owned liquidity layer built to grow the Stellar ecosystem.",
    votes: 82,
    accent: "cyan",
    tags: ["Liquidity", "Governance"],
  },
];

export const categoryFilters: CategoryFilter[] = [
  "All projects",
  "DeFi",
  "Payments",
  "Wallets",
  "Developer tools",
];

export const sortOptions: SortOption[] = ["Trending", "Newest"];
