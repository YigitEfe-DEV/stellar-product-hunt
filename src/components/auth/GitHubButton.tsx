"use client";

import { signInWithGitHub } from "@/lib/auth/actions";
import { SubmitButton } from "./SubmitButton";

export function GitHubButton({ next, label }: { next: string; label: string }) {
  return (
    <form action={signInWithGitHub}>
      <input type="hidden" name="next" value={next} />
      <SubmitButton label={label} pendingLabel="Redirecting to GitHub" variant="secondary" icon="github" />
    </form>
  );
}
