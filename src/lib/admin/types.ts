import type { AmbassadorApplication } from "@/lib/ambassador/types";

export type AdminApplication = AmbassadorApplication & {
  applicant: {
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
  reviewer: {
    username: string;
    displayName: string | null;
  } | null;
};

export type AdminProject = {
  id: string;
  slug: string;
  name: string;
  category: string;
  status: string;
  isFeatured: boolean;
  voteCount: number;
  createdAt: string;
  // Null for directory (seed) listings, which have no owner.
  ownerId: string | null;
  ownerUsername: string | null;
  ownerDisplayName: string | null;
};

export type AdminComment = {
  id: string;
  projectId: string;
  projectSlug: string | null;
  projectName: string | null;
  authorId: string;
  authorUsername: string | null;
  authorDisplayName: string | null;
  authorIsAmbassador: boolean;
  body: string;
  createdAt: string;
};

export type AdminMember = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: "member" | "admin";
  isAmbassador: boolean;
  createdAt: string;
};

export type AdminDashboardData = {
  available: boolean;
  error?: boolean;
  applications: AdminApplication[];
  projects: AdminProject[];
  comments: AdminComment[];
  members: AdminMember[];
};
