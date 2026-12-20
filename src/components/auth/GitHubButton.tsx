"use client";

import { useI18n } from "@/i18n/client";
import { signInWithGitHub } from "@/lib/auth/actions";
import { LocaleField } from "./LocaleField";
import { SubmitButton } from "./SubmitButton";

export function GitHubButton({ next, label }: { next: string; label: string }) {
  const { dict } = useI18n();
  return (
    <form action={signInWithGitHub}>
      <input type="hidden" name="next" value={next} />
      <LocaleField />
      <SubmitButton
        label={label}
        pendingLabel={dict.auth.form.redirectingToGithub}
        variant="secondary"
        icon="github"
      />
    </form>
  );
}
