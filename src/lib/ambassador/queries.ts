import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import type { AmbassadorApplication } from "./types";

type ApplicationRow = Database["public"]["Tables"]["ambassador_applications"]["Row"];

function isMissingTableError(code?: string) {
  return code === "PGRST205" || code === "42P01";
}

export function mapApplicationRow(row: ApplicationRow): AmbassadorApplication {
  return {
    id: row.id,
    userId: row.user_id,
    status: row.status,
    contributionSummary: row.contribution_summary,
    proofUrl: row.proof_url,
    stellarProfileUrl: row.stellar_profile_url,
    region: row.region,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    reviewerNotes: row.reviewer_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getMyAmbassadorApplications(): Promise<{
  available: boolean;
  error?: boolean;
  applications: AmbassadorApplication[];
}> {
  if (!isSupabaseConfigured()) {
    return { available: false, applications: [] };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { available: true, applications: [] };
  }

  const { data, error } = await supabase
    .from("ambassador_applications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    if (isMissingTableError(error.code)) {
      return { available: false, applications: [] };
    }
    return { available: true, error: true, applications: [] };
  }

  return {
    available: true,
    applications: (data ?? []).map(mapApplicationRow),
  };
}
