"use server";

import { revalidatePath } from "next/cache";
import { locales } from "@/i18n/config";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { mapApplicationRow } from "./queries";
import type { AmbassadorApplication } from "./types";
import {
  validateAmbassadorApplication,
  type AmbassadorApplicationErrors,
} from "./validation";

function isMissingTableError(code?: string) {
  return code === "PGRST205" || code === "42P01";
}

export type SubmitApplicationResult =
  | { ok: true; application: AmbassadorApplication }
  | {
      ok: false;
      reason:
        | "unconfigured"
        | "auth_required"
        | "already_ambassador"
        | "already_pending"
        | "validation"
        | "failed";
      errors?: AmbassadorApplicationErrors;
    };

export async function submitAmbassadorApplication(raw: {
  contributionSummary: string;
  proofUrl: string;
  stellarProfileUrl?: string;
  region?: string;
}): Promise<SubmitApplicationResult> {
  if (
    typeof raw !== "object" ||
    raw === null ||
    typeof raw.contributionSummary !== "string" ||
    typeof raw.proofUrl !== "string" ||
    (raw.stellarProfileUrl !== undefined && typeof raw.stellarProfileUrl !== "string") ||
    (raw.region !== undefined && typeof raw.region !== "string")
  ) {
    return { ok: false, reason: "failed" };
  }

  const checked = validateAmbassadorApplication(raw);
  if (!checked.ok) {
    return { ok: false, reason: "validation", errors: checked.errors };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, reason: "unconfigured" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, reason: "auth_required" };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("is_ambassador")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError?.code === "42703") {
    return { ok: false, reason: "unconfigured" };
  }
  if (profile?.is_ambassador) {
    return { ok: false, reason: "already_ambassador" };
  }

  const { data: inserted, error } = await supabase
    .from("ambassador_applications")
    .insert({
      user_id: user.id,
      contribution_summary: checked.data.contributionSummary,
      proof_url: checked.data.proofUrl,
      stellar_profile_url: checked.data.stellarProfileUrl,
      region: checked.data.region,
    })
    .select("*")
    .single();

  if (error || !inserted) {
    if (isMissingTableError(error?.code)) {
      return { ok: false, reason: "unconfigured" };
    }
    if (error?.code === "23505") {
      return { ok: false, reason: "already_pending" };
    }
    return { ok: false, reason: "failed" };
  }

  for (const locale of locales) {
    revalidatePath(`/${locale}/ambassador`);
  }

  return {
    ok: true,
    application: mapApplicationRow(inserted),
  };
}
