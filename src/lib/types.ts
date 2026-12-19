export type ProjectAccent = "gold" | "blue" | "violet" | "green" | "pink" | "cyan";

export type ProjectCategory = "DeFi" | "Payments" | "Wallets" | "Developer tools";

export type CategoryFilter = "All projects" | ProjectCategory;

export type SortOption = "Trending" | "Newest";

export type Project = {
  id: number;
  name: string;
  symbol: string;
  category: ProjectCategory;
  description: string;
  votes: number;
  accent: ProjectAccent;
  tags: string[];
};
