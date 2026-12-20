"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { locales, localizePath, toLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { format } from "@/i18n/format";
import { getCurrentUser } from "@/lib/auth/user";
import type { Json } from "@/lib/supabase/database.types";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { seedProjects } from "./seed";
import {
  normalizeUrl,
  validateSubmission,
  type SubmissionErrors,
  type SubmissionValues,
} from "./validation";

export type ProjectActionResult = {
  errors?: SubmissionErrors;
  error?: string;
};

const PROJECT_MEDIA_BUCKET = "project-media";
const LOGO_MAX_BYTES = 1024 * 1024;
const COVER_MAX_BYTES = 4 * 1024 * 1024;
const seedSlugs = new Set(seedProjects.map((project) => project.slug));

type DetectedImage = { mime: "image/png" | "image/jpeg" | "image/webp"; ext: "png" | "jpg" | "webp" };

function detectImageType(bytes: Uint8Array): DetectedImage | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

function readUploadedFile(formData: FormData, field: "logo" | "cover"): File | null {
  const entry = formData.get(field);
  if (!(entry instanceof File) || entry.size === 0) return null;
  return entry;
}

async function prepareImageUpload(
  file: File,
  kind: "logo" | "cover",
  uploadErrorTemplate: string,
): Promise<{ buffer: Uint8Array; detected: DetectedImage } | { error: string }> {
  const limit = kind === "logo" ? LOGO_MAX_BYTES : COVER_MAX_BYTES;
  const limitLabel = kind === "logo" ? "1 MB" : "4 MB";
  if (file.size > limit) {
    return { error: format(uploadErrorTemplate, { limit: limitLabel }) };
  }
  const buffer = new Uint8Array(await file.arrayBuffer());
  const detected = detectImageType(buffer);
  if (!detected) {
    return { error: format(uploadErrorTemplate, { limit: limitLabel }) };
  }
  return { buffer, detected };
}

function extractUserStoragePath(url: string | null | undefined, userId: string): string | null {
  if (!url || !isSupabaseConfigured()) return null;
  try {
    const base = new URL(getSupabaseEnv().url).origin;
    const parsed = new URL(url);
    if (parsed.origin !== base) return null;
    const prefix = `/storage/v1/object/public/${PROJECT_MEDIA_BUCKET}/`;
    if (!parsed.pathname.startsWith(prefix)) return null;
    const objectPath = decodeURIComponent(parsed.pathname.slice(prefix.length));
    if (!objectPath.startsWith(`${userId}/`) || objectPath.includes("..")) return null;
    return objectPath;
  } catch {
    return null;
  }
}

async function removeStoragePaths(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paths: string[],
): Promise<boolean> {
  if (paths.length === 0) return true;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { error } = await supabase.storage.from(PROJECT_MEDIA_BUCKET).remove(paths);
    if (!error) return true;
    if (attempt === 1) {
      console.error("[project-media] failed to remove storage objects:", paths, error.message);
    }
  }
  return false;
}

function parseValues(raw: FormDataEntryValue | null): SubmissionValues | null {
  if (typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;
    const str = (key: string) => (typeof parsed[key] === "string" ? parsed[key] : "");
    const strArray = (key: string) =>
      Array.isArray(parsed[key])
        ? parsed[key].filter((item): item is string => typeof item === "string")
        : [];
    const teamRaw = Array.isArray(parsed.team) ? parsed.team : [];
    const team = teamRaw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((member) => ({
        name: typeof member.name === "string" ? member.name : "",
        role: typeof member.role === "string" ? member.role : "",
        username: typeof member.username === "string" ? member.username : "",
        url: typeof member.url === "string" ? member.url : "",
      }));

    return {
      name: str("name"),
      slug: str("slug").trim().toLowerCase(),
      shortDescription: str("shortDescription"),
      description: str("description"),
      category: str("category"),
      status: str("status"),
      tags: strArray("tags")
        .map((tag) => tag.trim())
        .filter(Boolean),
      stellarTechnologies: Array.from(new Set(strArray("stellarTechnologies"))),
      website: str("website"),
      github: str("github"),
      demo: str("demo"),
      team,
    };
  } catch {
    return null;
  }
}

function serializeTeam(values: SubmissionValues): Json {
  return values.team
    .filter((member) => member.name.trim())
    .map((member) => {
      const entry: Record<string, string> = { name: member.name.trim().slice(0, 80) };
      const role = member.role.trim().slice(0, 80);
      const username = member.username.trim().toLowerCase();
      const url = normalizeUrl(member.url);
      if (role) entry.role = role;
      if (username) entry.username = username;
      if (url) entry.url = url;
      return entry;
    });
}

function revalidateProjectCaches(options: {
  slugs: string[];
  ownerId: string;
  ownerUsername: string | null;
}) {
  updateTag("projects");
  updateTag(`owner-projects:${options.ownerId}`);
  const uniqueSlugs = Array.from(new Set(options.slugs.filter(Boolean)));
  for (const slug of uniqueSlugs) {
    updateTag(`project:${slug}`);
  }
  for (const locale of locales) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/discover`);
    revalidatePath(`/${locale}/submit`);
    for (const slug of uniqueSlugs) {
      revalidatePath(`/${locale}/projects/${slug}`);
    }
    if (options.ownerUsername) {
      revalidatePath(`/${locale}/u/${options.ownerUsername}`);
    }
  }
  revalidatePath("/sitemap.xml");
}

function normalizeActionValues(values: SubmissionValues) {
  const dedupedTags: string[] = [];
  const seen = new Set<string>();
  for (const raw of values.tags) {
    const tag = raw.trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    dedupedTags.push(tag);
  }
  return {
    name: values.name.trim().slice(0, 80),
    slug: values.slug.trim().toLowerCase(),
    shortDescription: values.shortDescription.trim(),
    description: values.description.trim() || null,
    category: values.category,
    status: values.status,
    tags: dedupedTags,
    stellarTechnologies: values.stellarTechnologies,
    websiteUrl: normalizeUrl(values.website) || null,
    githubUrl: normalizeUrl(values.github) || null,
    demoUrl: normalizeUrl(values.demo) || null,
    team: serializeTeam(values),
  };
}

export async function createProject(formData: FormData): Promise<ProjectActionResult> {
  const lang: Locale = toLocale(formData.get("lang"));
  const dict = getDictionary(lang);
  const m = dict.submitErrors;

  if (!isSupabaseConfigured()) return { error: m.notConfigured };

  const user = await getCurrentUser();
  if (!user) return { error: m.sessionEnded };
  if (!user.username) return { error: m.profileMissing };

  const values = parseValues(formData.get("payload"));
  if (!values) return { error: m.invalidPayload };

  const errors = validateSubmission(values, Array.from(seedSlugs), m);
  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  const logoFile = readUploadedFile(formData, "logo");
  const coverFile = readUploadedFile(formData, "cover");
  const preparedLogo = logoFile
    ? await prepareImageUpload(logoFile, "logo", dict.submitForm.uploadError)
    : null;
  if (preparedLogo && "error" in preparedLogo) {
    return { errors: { logo: preparedLogo.error } };
  }
  const preparedCover = coverFile
    ? await prepareImageUpload(coverFile, "cover", dict.submitForm.uploadError)
    : null;
  if (preparedCover && "error" in preparedCover) {
    return { errors: { cover: preparedCover.error } };
  }

  const normalized = normalizeActionValues(values);
  const supabase = await createClient();
  const uploadedPaths: string[] = [];

  const cleanupUploads = async () => {
    await removeStoragePaths(supabase, uploadedPaths);
  };

  let logoUrl: string | null = null;
  let logoAlt: string | null = null;
  let coverUrl: string | null = null;
  let coverAlt: string | null = null;

  if (preparedLogo) {
    const path = `${user.id}/logo-${crypto.randomUUID()}.${preparedLogo.detected.ext}`;
    const { error: uploadError } = await supabase.storage
      .from(PROJECT_MEDIA_BUCKET)
      .upload(path, preparedLogo.buffer, {
        contentType: preparedLogo.detected.mime,
        cacheControl: "31536000",
        upsert: false,
      });
    if (uploadError) return { error: m.imageUploadFailed };
    uploadedPaths.push(path);
    logoUrl = supabase.storage.from(PROJECT_MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
    logoAlt = format(dict.submitForm.logoAlt, { name: normalized.name }).slice(0, 160);
  }

  if (preparedCover) {
    const path = `${user.id}/cover-${crypto.randomUUID()}.${preparedCover.detected.ext}`;
    const { error: uploadError } = await supabase.storage
      .from(PROJECT_MEDIA_BUCKET)
      .upload(path, preparedCover.buffer, {
        contentType: preparedCover.detected.mime,
        cacheControl: "31536000",
        upsert: false,
      });
    if (uploadError) {
      await cleanupUploads();
      return { error: m.imageUploadFailed };
    }
    uploadedPaths.push(path);
    coverUrl = supabase.storage.from(PROJECT_MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
    coverAlt = format(dict.submitForm.coverAlt, { name: normalized.name }).slice(0, 160);
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      owner_id: user.id,
      slug: normalized.slug,
      name: normalized.name,
      short_description: normalized.shortDescription,
      description: normalized.description,
      category: normalized.category,
      status: normalized.status,
      tags: normalized.tags,
      stellar_technologies: normalized.stellarTechnologies,
      website_url: normalized.websiteUrl,
      github_url: normalized.githubUrl,
      demo_url: normalized.demoUrl,
      team: normalized.team,
      logo_url: logoUrl,
      logo_alt: logoAlt,
      cover_url: coverUrl,
      cover_alt: coverAlt,
    })
    .select("slug")
    .single();

  if (error || !data) {
    await cleanupUploads();
    if (error?.code === "23505") {
      return { errors: { slug: m.slugTaken } };
    }
    if (error?.code === "23514") {
      return { error: m.invalidPayload };
    }
    return { error: m.saveFailed };
  }

  revalidateProjectCaches({
    slugs: [data.slug],
    ownerId: user.id,
    ownerUsername: user.username,
  });

  redirect(localizePath(lang, `/projects/${data.slug}`));
}

export async function updateProject(formData: FormData): Promise<ProjectActionResult> {
  const lang: Locale = toLocale(formData.get("lang"));
  const dict = getDictionary(lang);
  const m = dict.submitErrors;

  if (!isSupabaseConfigured()) return { error: m.notConfigured };

  const user = await getCurrentUser();
  if (!user) return { error: m.sessionEnded };

  const projectId = formData.get("projectId");
  if (typeof projectId !== "string" || !projectId) return { error: m.invalidPayload };

  const values = parseValues(formData.get("payload"));
  if (!values) return { error: m.invalidPayload };

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await supabase
    .from("projects")
    .select("id, owner_id, slug, logo_url, logo_alt, cover_url, cover_alt")
    .eq("id", projectId)
    .maybeSingle();

  if (fetchError || !existing || existing.owner_id !== user.id) {
    return { error: m.notOwner };
  }

  const disallowedSlugs = Array.from(seedSlugs).filter((slug) => slug !== existing.slug);
  const errors = validateSubmission(values, disallowedSlugs, m);
  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  const removeLogo = formData.get("removeLogo") === "true";
  const removeCover = formData.get("removeCover") === "true";
  const logoFile = readUploadedFile(formData, "logo");
  const coverFile = readUploadedFile(formData, "cover");

  const preparedLogo = logoFile
    ? await prepareImageUpload(logoFile, "logo", dict.submitForm.uploadError)
    : null;
  if (preparedLogo && "error" in preparedLogo) {
    return { errors: { logo: preparedLogo.error } };
  }
  const preparedCover = coverFile
    ? await prepareImageUpload(coverFile, "cover", dict.submitForm.uploadError)
    : null;
  if (preparedCover && "error" in preparedCover) {
    return { errors: { cover: preparedCover.error } };
  }

  const normalized = normalizeActionValues(values);
  const newlyUploadedPaths: string[] = [];
  const stalePaths: string[] = [];

  const cleanupNewUploads = async () => {
    await removeStoragePaths(supabase, newlyUploadedPaths);
  };

  let logoUrl: string | null = existing.logo_url;
  let logoAlt: string | null = existing.logo_alt;
  let coverUrl: string | null = existing.cover_url;
  let coverAlt: string | null = existing.cover_alt;

  if (preparedLogo) {
    const path = `${user.id}/logo-${crypto.randomUUID()}.${preparedLogo.detected.ext}`;
    const { error: uploadError } = await supabase.storage
      .from(PROJECT_MEDIA_BUCKET)
      .upload(path, preparedLogo.buffer, {
        contentType: preparedLogo.detected.mime,
        cacheControl: "31536000",
        upsert: false,
      });
    if (uploadError) return { error: m.imageUploadFailed };
    newlyUploadedPaths.push(path);
    const oldPath = extractUserStoragePath(existing.logo_url, user.id);
    if (oldPath) stalePaths.push(oldPath);
    logoUrl = supabase.storage.from(PROJECT_MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
    logoAlt = format(dict.submitForm.logoAlt, { name: normalized.name }).slice(0, 160);
  } else if (removeLogo) {
    const oldPath = extractUserStoragePath(existing.logo_url, user.id);
    if (oldPath) stalePaths.push(oldPath);
    logoUrl = null;
    logoAlt = null;
  } else if (logoUrl) {
    logoAlt = format(dict.submitForm.logoAlt, { name: normalized.name }).slice(0, 160);
  }

  if (preparedCover) {
    const path = `${user.id}/cover-${crypto.randomUUID()}.${preparedCover.detected.ext}`;
    const { error: uploadError } = await supabase.storage
      .from(PROJECT_MEDIA_BUCKET)
      .upload(path, preparedCover.buffer, {
        contentType: preparedCover.detected.mime,
        cacheControl: "31536000",
        upsert: false,
      });
    if (uploadError) {
      await cleanupNewUploads();
      return { error: m.imageUploadFailed };
    }
    newlyUploadedPaths.push(path);
    const oldPath = extractUserStoragePath(existing.cover_url, user.id);
    if (oldPath) stalePaths.push(oldPath);
    coverUrl = supabase.storage.from(PROJECT_MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
    coverAlt = format(dict.submitForm.coverAlt, { name: normalized.name }).slice(0, 160);
  } else if (removeCover) {
    const oldPath = extractUserStoragePath(existing.cover_url, user.id);
    if (oldPath) stalePaths.push(oldPath);
    coverUrl = null;
    coverAlt = null;
  } else if (coverUrl) {
    coverAlt = format(dict.submitForm.coverAlt, { name: normalized.name }).slice(0, 160);
  }

  const { data: updated, error } = await supabase
    .from("projects")
    .update({
      slug: normalized.slug,
      name: normalized.name,
      short_description: normalized.shortDescription,
      description: normalized.description,
      category: normalized.category,
      status: normalized.status,
      tags: normalized.tags,
      stellar_technologies: normalized.stellarTechnologies,
      website_url: normalized.websiteUrl,
      github_url: normalized.githubUrl,
      demo_url: normalized.demoUrl,
      team: normalized.team,
      logo_url: logoUrl,
      logo_alt: logoAlt,
      cover_url: coverUrl,
      cover_alt: coverAlt,
    })
    .eq("id", existing.id)
    .eq("owner_id", user.id)
    .select("slug")
    .maybeSingle();

  if (error || !updated) {
    await cleanupNewUploads();
    if (error?.code === "23505") {
      return { errors: { slug: m.slugTaken } };
    }
    if (error?.code === "23514") {
      return { error: m.invalidPayload };
    }
    return { error: m.saveFailed };
  }

  if (stalePaths.length > 0) {
    await removeStoragePaths(supabase, stalePaths);
  }

  revalidateProjectCaches({
    slugs: [existing.slug, updated.slug],
    ownerId: user.id,
    ownerUsername: user.username,
  });

  redirect(localizePath(lang, `/projects/${updated.slug}`));
}

export async function deleteProject(formData: FormData): Promise<ProjectActionResult> {
  const lang: Locale = toLocale(formData.get("lang"));
  const m = getDictionary(lang).submitErrors;

  if (!isSupabaseConfigured()) return { error: m.notConfigured };

  const user = await getCurrentUser();
  if (!user) return { error: m.sessionEnded };

  const projectId = formData.get("projectId");
  if (typeof projectId !== "string" || !projectId) return { error: m.invalidPayload };

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await supabase
    .from("projects")
    .select("id, owner_id, slug, logo_url, cover_url")
    .eq("id", projectId)
    .maybeSingle();

  if (fetchError || !existing || existing.owner_id !== user.id) {
    return { error: m.deleteFailed };
  }

  const pathsToRemove = [
    extractUserStoragePath(existing.logo_url, user.id),
    extractUserStoragePath(existing.cover_url, user.id),
  ].filter((value): value is string => Boolean(value));

  // Remove uploaded media before deleting the listing so a storage failure
  // aborts deletion cleanly instead of leaving orphaned public images behind.
  if (pathsToRemove.length > 0) {
    const removed = await removeStoragePaths(supabase, pathsToRemove);
    if (!removed) return { error: m.deleteFailed };
  }

  const { data: deleted, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", existing.id)
    .eq("owner_id", user.id)
    .select("slug")
    .maybeSingle();

  if (error || !deleted) {
    return { error: m.deleteFailed };
  }

  revalidateProjectCaches({
    slugs: [deleted.slug],
    ownerId: user.id,
    ownerUsername: user.username,
  });

  redirect(
    localizePath(lang, user.username ? `/u/${user.username}` : "/discover"),
  );
}
