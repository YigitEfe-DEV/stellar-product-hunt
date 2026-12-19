"use server";

import { revalidatePath } from "next/cache";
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
// update to the caller's own row and editable columns.
export async function updateProfile(
  _state: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const { input, errors } = parseProfileForm(formData);
  if (Object.keys(errors).length > 0) {
    return { values: input, errors, error: "Fix the highlighted fields and save again." };
  }
  if (!isSupabaseConfigured()) {
    return { values: input, error: "Profiles aren’t available: Supabase isn’t configured." };
  }

  const user = await getCurrentUser();
  if (!user) return { values: input, error: "Your session has ended. Log in again to save." };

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
      return { values: input, errors: { username: "That username is taken. Choose another." } };
    }
    if (error.code === "23514") {
      return {
        values: input,
        error: "One of the fields isn’t in a valid format. Check them and save again.",
      };
    }
    return { values: input, error: "We couldn’t save your profile. Try again in a moment." };
  }
  if (!data) {
    return {
      values: input,
      error: "Your profile wasn’t found. Run the profiles migration (see README) and try again.",
    };
  }

  if (user.username && user.username !== data.username) revalidatePath(`/u/${user.username}`);
  revalidatePath(`/u/${data.username}`);
  return { values: input, success: "Profile saved." };
}
