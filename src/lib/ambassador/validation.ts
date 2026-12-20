export const SUMMARY_MIN_LENGTH = 20;
export const SUMMARY_MAX_LENGTH = 2000;
export const REGION_MAX_LENGTH = 80;
export const URL_MAX_LENGTH = 300;

export type AmbassadorApplicationInput = {
  contributionSummary: string;
  proofUrl: string;
  stellarProfileUrl: string;
  region: string;
};

export type AmbassadorApplicationErrors = Partial<
  Record<keyof AmbassadorApplicationInput, "required" | "too_short" | "too_long" | "invalid_url">
>;

export function codePointLength(value: string): number {
  return Array.from(value).length;
}

function stripControlChars(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function isValidHttpUrl(raw: string): boolean {
  const len = codePointLength(raw);
  if (len < 8 || len > URL_MAX_LENGTH) return false;
  if (!/^https?:\/\/[^\s/]+\.[^\s]+$/.test(raw)) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateAmbassadorApplication(raw: {
  contributionSummary: string;
  proofUrl: string;
  stellarProfileUrl?: string;
  region?: string;
}):
  | {
      ok: true;
      data: {
        contributionSummary: string;
        proofUrl: string;
        stellarProfileUrl: string | null;
        region: string | null;
      };
    }
  | { ok: false; errors: AmbassadorApplicationErrors } {
  const contributionSummary = stripControlChars(raw.contributionSummary).replace(/\n{3,}/g, "\n\n");
  const proofUrl = stripControlChars(raw.proofUrl);
  const stellarProfileUrl = stripControlChars(raw.stellarProfileUrl ?? "");
  const region = stripControlChars(raw.region ?? "");

  const errors: AmbassadorApplicationErrors = {};
  const summaryLen = codePointLength(contributionSummary);
  const regionLen = codePointLength(region);

  if (summaryLen === 0) {
    errors.contributionSummary = "required";
  } else if (summaryLen < SUMMARY_MIN_LENGTH) {
    errors.contributionSummary = "too_short";
  } else if (summaryLen > SUMMARY_MAX_LENGTH) {
    errors.contributionSummary = "too_long";
  }

  if (proofUrl.length === 0) {
    errors.proofUrl = "required";
  } else if (!isValidHttpUrl(proofUrl)) {
    errors.proofUrl = "invalid_url";
  }

  if (stellarProfileUrl.length > 0 && !isValidHttpUrl(stellarProfileUrl)) {
    errors.stellarProfileUrl = "invalid_url";
  }

  if (regionLen > 0) {
    if (regionLen < 2) errors.region = "too_short";
    else if (regionLen > REGION_MAX_LENGTH) errors.region = "too_long";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      contributionSummary,
      proofUrl,
      stellarProfileUrl: stellarProfileUrl || null,
      region: region || null,
    },
  };
}
