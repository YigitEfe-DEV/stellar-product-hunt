export type AmbassadorApplicationStatus = "pending" | "approved" | "rejected";

export type AmbassadorApplication = {
  id: string;
  userId: string;
  status: AmbassadorApplicationStatus;
  contributionSummary: string;
  proofUrl: string;
  stellarProfileUrl: string | null;
  region: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewerNotes: string | null;
  createdAt: string;
  updatedAt: string;
};
