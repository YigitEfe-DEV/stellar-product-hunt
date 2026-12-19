import { isCategoryId, isStatus, isTechnologyId } from "./catalog";
import { isReservedSlug } from "./slug";
import { USERNAME_PATTERN } from "@/lib/profiles/validation";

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
export function validateSubmission(v: SubmissionValues, existingSlugs: string[]): SubmissionErrors {
  const e: SubmissionErrors = {};
  if (!v.name.trim()) e.name = "Enter your project name.";
  if (!/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/.test(v.slug))
    e.slug = "Use 3–60 lowercase letters, numbers, and hyphens.";
  else if (isReservedSlug(v.slug)) e.slug = "This slug is reserved. Choose another.";
  else if (existingSlugs.includes(v.slug))
    e.slug = "This slug is already used by a current listing.";
  if (!v.shortDescription.trim()) e.shortDescription = "Add a short description.";
  else if (v.shortDescription.length > SHORT_DESCRIPTION_MAX)
    e.shortDescription = `Keep this to ${SHORT_DESCRIPTION_MAX} characters.`;
  if (v.description.length > FULL_DESCRIPTION_MAX)
    e.description = `Keep this under ${FULL_DESCRIPTION_MAX} characters.`;
  if (!isCategoryId(v.category)) e.category = "Choose a category.";
  if (!isStatus(v.status)) e.status = "Choose a project status.";
  if (!normalizeUrl(v.website) && !normalizeUrl(v.github) && !normalizeUrl(v.demo))
    e.website = "Add at least one valid project link.";
  for (const [key, value] of [
    ["website", v.website],
    ["demo", v.demo],
  ] as const)
    if (value.trim() && !normalizeUrl(value)) e[key] = "Enter a valid URL, such as example.com.";
  if (v.github.trim()) {
    const url = normalizeUrl(v.github);
    if (!url || !/^https:\/\/github\.com\/[^/]+\/[^/]+(?:\/|$)/i.test(url))
      e.github = "Use a GitHub repository URL, such as github.com/owner/repo.";
  }
  if (v.tags.length > TAG_MAX) e.tags = `Use no more than ${TAG_MAX} technology tags.`;
  if (v.tags.some((tag) => tag.length > 24)) e.tags = "Each tag can be up to 24 characters.";
  if (v.stellarTechnologies.some((id) => !isTechnologyId(id)))
    e.stellarTechnologies = "Choose valid Stellar technologies.";
  if (!v.team.length || !v.team[0].name.trim())
    e.team = "Add at least one team member with a name.";
  v.team.forEach((member, i) => {
    const label = `Team member ${i + 1}`;
    if (i > 0 && !member.name.trim() && (member.role || member.username || member.url).trim())
      e[`team.${i}.name`] = `${label}: add a name or remove this member.`;
    if (member.username.trim() && !USERNAME_PATTERN.test(member.username.trim().toLowerCase()))
      e[`team.${i}.username`] = `${label}: usernames use 3–30 lowercase letters, numbers, - or _.`;
    if (member.url.trim() && !normalizeUrl(member.url))
      e[`team.${i}.url`] = `${label}: enter a valid profile URL, such as example.com.`;
  });
  if (v.team.length > TEAM_MAX) e.team = `Add up to ${TEAM_MAX} team members.`;
  return e;
}
