import { isCategoryId, isStatus, isTechnologyId } from "./catalog";
import { isReservedSlug } from "./slug";
import { USERNAME_PATTERN } from "@/lib/profiles/validation";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";

export const SHORT_DESCRIPTION_MAX = 120;
export const FULL_DESCRIPTION_MAX = 5000;
export const TAG_MAX = 8;
export const TEAM_MAX = 8;
export type SubmissionValues = {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: string;
  status: string;
  tags: string[];
  stellarTechnologies: string[];
  website: string;
  github: string;
  demo: string;
  team: { name: string; role: string; username: string; url: string }[];
};
export type SubmissionErrors = Partial<Record<keyof SubmissionValues | string, string>>;
export function normalizeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(
      /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`,
    );
    // Only web links, and only real host names (example.com, not "example").
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    if (!parsed.hostname.includes(".")) return "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}
// Messages come from the active dictionary (dict.submitErrors).
export function validateSubmission(
  v: SubmissionValues,
  existingSlugs: string[],
  m: Dictionary["submitErrors"],
): SubmissionErrors {
  const e: SubmissionErrors = {};
  if (!v.name.trim()) e.name = m.name;
  if (!/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/.test(v.slug)) e.slug = m.slugFormat;
  else if (isReservedSlug(v.slug)) e.slug = m.slugReserved;
  else if (existingSlugs.includes(v.slug)) e.slug = m.slugTaken;
  if (!v.shortDescription.trim()) e.shortDescription = m.shortDescriptionRequired;
  else if (v.shortDescription.length > SHORT_DESCRIPTION_MAX)
    e.shortDescription = format(m.shortDescriptionMax, { max: SHORT_DESCRIPTION_MAX });
  if (v.description.length > FULL_DESCRIPTION_MAX)
    e.description = format(m.descriptionMax, { max: FULL_DESCRIPTION_MAX });
  if (!isCategoryId(v.category)) e.category = m.category;
  if (!isStatus(v.status)) e.status = m.status;
  if (!normalizeUrl(v.website) && !normalizeUrl(v.github) && !normalizeUrl(v.demo))
    e.website = m.linkRequired;
  for (const [key, value] of [
    ["website", v.website],
    ["demo", v.demo],
  ] as const)
    if (value.trim() && !normalizeUrl(value)) e[key] = m.url;
  if (v.github.trim()) {
    const url = normalizeUrl(v.github);
    if (!url || !/^https:\/\/github\.com\/[^/]+\/[^/]+(?:\/|$)/i.test(url)) e.github = m.github;
  }
  if (v.tags.length > TAG_MAX) e.tags = format(m.tagsMax, { max: TAG_MAX });
  if (v.tags.some((tag) => tag.length > 24)) e.tags = m.tagLength;
  if (v.stellarTechnologies.some((id) => !isTechnologyId(id))) e.stellarTechnologies = m.technologies;
  if (!v.team.length || !v.team[0].name.trim()) e.team = m.teamRequired;
  v.team.forEach((member, i) => {
    const label = format(m.memberLabel, { number: i + 1 });
    if (i > 0 && !member.name.trim() && (member.role || member.username || member.url).trim())
      e[`team.${i}.name`] = format(m.memberName, { label });
    if (member.username.trim() && !USERNAME_PATTERN.test(member.username.trim().toLowerCase()))
      e[`team.${i}.username`] = format(m.memberUsername, { label });
    if (member.url.trim() && !normalizeUrl(member.url))
      e[`team.${i}.url`] = format(m.memberUrl, { label });
  });
  if (v.team.length > TEAM_MAX) e.team = format(m.teamMax, { max: TEAM_MAX });
  return e;
}
