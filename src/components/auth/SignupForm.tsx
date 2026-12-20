"use client";

import { useActionState } from "react";
import { useI18n } from "@/i18n/client";
import { signUp, type AuthFormState } from "@/lib/auth/actions";
import { FormMessage } from "./FormMessage";
import { GitHubButton } from "./GitHubButton";
import { LocaleField } from "./LocaleField";
import { SubmitButton } from "./SubmitButton";
import { useAuthParams } from "./useAuthParams";

const initialState: AuthFormState = {};

export function SignupForm() {
  const { dict } = useI18n();
  const copy = dict.auth.form;
  const { next, redirectError } = useAuthParams();
  const [state, formAction] = useActionState(signUp, initialState);

  if (state.success) {
    return (
      <div className="auth-form">
        <FormMessage success={state.success} />
        <p className="auth-note">{copy.checkSpam}</p>
      </div>
    );
  }

  return (
    <>
      <GitHubButton next={next} label={copy.signUpWithGithub} />
      <div className="auth-divider">
        <span>{copy.orWithEmail}</span>
      </div>
      <form action={formAction} className="auth-form">
        <input type="hidden" name="next" value={next} />
        <LocaleField />
        <FormMessage error={state.error ?? redirectError ?? undefined} />
        <label className="field">
          <span>{copy.email}</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
          />
        </label>
        <label className="field">
          <span>{copy.password}</span>
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            aria-describedby="password-hint"
          />
          <small id="password-hint">{copy.passwordHint}</small>
        </label>
        <SubmitButton label={copy.createAccount} pendingLabel={copy.creatingAccount} />
      </form>
    </>
  );
}
