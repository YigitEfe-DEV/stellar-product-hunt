"use server";

import { revalidatePath, updateTag } from "next/cache";
import { locales, toLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/lib/auth/user";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { parseProfileForm, type ProfileErrors, type ProfileInput } from "./validation";

export type ProfileFormState = {
  values?: ProfileInput;
  errors?: ProfileErrors;
  error?: string;
  success?: string;
};

// Saves the signed-in user's profile. Validation here is for clear messages;
// the database enforces the same rules, and RLS plus column grants limit the
// update to the caller's own row and editable columns. The form sends the
// page locale in a hidden "lang" field (Server Actions cannot read root params).
export async function updateProfile(
  _state: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const lang = toLocale(formData.get("lang"));
  const m = getDictionary(lang).profileMessages;
  const { input, errors } = parseProfileForm(formData, m);
  if (Object.keys(errors).length > 0) {
    return { values: input, errors, error: m.fixFields };
  }
  if (!isSupabaseConfigured()) {
    return { values: input, error: m.notConfigured };
  }

  const user = await getCurrentUser();
  if (!user) return { values: input, error: m.sessionEnded };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({
      username: input.username,
      display_name: input.displayName,
      bio: input.bio,
      website_url: input.websiteUrl,
      github_url: input.githubUrl,
    })
    .eq("id", user.id)
    .select("username")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return { values: input, errors: { username: m.usernameTaken } };
    }
    if (error.code === "23514") {
      return { values: input, error: m.invalidFormat };
    }
    return { values: input, error: m.saveFailed };
  }
  if (!data) {
    return { values: input, error: m.notFound };
  }

  // Profile pages render under /[lang]/u/... (internal paths): refresh both
  // languages.
  for (const locale of locales) {
    const page = (username: string) => `/${locale}/u/${username}`;
    if (user.username && user.username !== data.username) revalidatePath(page(user.username));
    revalidatePath(page(data.username));
  }
  updateTag("comments");
  return { values: input, success: m.saved };
}
