// Project domain model. Shared by the seed data, the submission flow and
// (later) the Supabase implementation, so field names map 1:1 to the
// future `projects` tables.

export type ProjectStatus = "building" | "in-development" | "live";

export type ProjectCategoryId =
  | "defi"
  | "payments"
  | "wallets"
  | "developer-tools"
  | "infrastructure"
  | "anchors-ramps"
  | "real-world-assets"
  | "gaming-nfts"
  | "social-community"
  | "analytics"
  | "education";

export type ProjectCategory = {
  id: ProjectCategoryId;
  label: string;
};

// Stellar network features and standards a project builds on.
export type StellarTechnologyId =
  | "soroban"
  | "stellar-asset-contract"
  | "sdex"
  | "liquidity-pools"
  | "path-payments"
  | "stellar-assets"
  | "anchors-sep-24"
  | "sep-10-auth"
  | "sep-31"
  | "passkeys"
  | "stellar-rpc"
  | "horizon"
  | "wallets-kit";

export type ProjectTechnology = {
  id: StellarTechnologyId;
  label: string;
  description: string;
};

export type ProjectImage = {
  // Absolute path under /public, an https URL, or a blob: URL for local
  // previews that never leave the browser.
  src: string;
  alt: string;
  width?: number;
  height?: number;
  // Where the asset came from, for seed listings ("Official website").
  credit?: string;
};

export type ProjectLinks = {
  website?: string;
  github?: string;
  demo?: string;
};

export type ProjectTeamMember = {
  name: string;
  role?: string;
  // Stellar / Hunt username, when the member has a profile here.
  username?: string;
  // External profile (GitHub, X, personal site).
  url?: string;
};

// "seed": added by maintainers from public information.
// "preview": a local submission preview that exists only in this browser.
// "submitted": a team-submitted listing (stored in Supabase, Phase 4 backend).
export type ProjectSource = "seed" | "preview" | "submitted";

export type Project = {
  slug: string;
  name: string;
  // One line, shown in lists. Max 120 characters.
  shortDescription: string;
  // Paragraphs separated by blank lines. Plain text, no HTML.
  description?: string;
  logo?: ProjectImage;
  cover?: ProjectImage;
  category: ProjectCategoryId;
  status: ProjectStatus;
  // Free-form technology tags, e.g. "TypeScript", "Rust".
  tags: string[];
  stellarTechnologies: StellarTechnologyId[];
  links: ProjectLinks;
  team: ProjectTeamMember[];
  source: ProjectSource;
};

export type SortOption = "top" | "name";

export type DiscoveryParams = {
  category: ProjectCategoryId | null;
  sort: SortOption;
  search: string;
};
