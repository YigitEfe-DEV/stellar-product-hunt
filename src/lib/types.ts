export type ProjectCategory = "DeFi" | "Wallets" | "Developer tools";

export type ProjectStage = "Mainnet" | "Testnet" | "In development";

export type Project = {
  // URL segment for /projects/<slug>. Unique across all projects.
  slug: string;
  name: string;
  category: ProjectCategory;
  description: string;
  stage?: ProjectStage;
  website?: string;
  tags: string[];
};

export type SortOption = "top" | "name";

export type DiscoveryParams = {
  category: ProjectCategory | null;
  sort: SortOption;
  search: string;
};
