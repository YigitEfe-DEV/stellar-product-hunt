"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { resendConfirmation, signIn, type AuthFormState } from "@/lib/auth/actions";
import { FormMessage } from "./FormMessage";
import { GitHubButton } from "./GitHubButton";
import { LocaleField } from "./LocaleField";
import { SubmitButton } from "./SubmitButton";
import { useAuthParams } from "./useAuthParams";

const initialState: AuthFormState = {};

export function LoginForm() {
  const { lang, dict } = useI18n();
  const copy = dict.auth.form;
  const { next, redirectError } = useAuthParams();
  const [state, formAction] = useActionState(signIn, initialState);
  const [resendState, resendAction] = useActionState(resendConfirmation, initialState);

  return (
    <>
      <GitHubButton next={next} label={copy.continueWithGithub} />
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
          <span className="field-row">
            {copy.password}
            <Link href={localizePath(lang, "/forgot-password")} className="field-link">
              {copy.forgotPassword}
            </Link>
          </span>
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <SubmitButton label={copy.logIn} pendingLabel={copy.loggingIn} />
      </form>
      {state.unconfirmed ? (
        <form action={resendAction} className="auth-resend">
          <input type="hidden" name="email" value={state.email ?? ""} />
          <LocaleField />
          <FormMessage error={resendState.error} success={resendState.success} />
          {resendState.success ? null : (
            <SubmitButton
              label={copy.resendConfirmation}
              pendingLabel={copy.sending}
              variant="secondary"
            />
          )}
        </form>
      ) : null}
    </>
  );
}
