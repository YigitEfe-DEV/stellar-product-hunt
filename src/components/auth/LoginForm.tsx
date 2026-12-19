"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resendConfirmation, signIn, type AuthFormState } from "@/lib/auth/actions";
import { FormMessage } from "./FormMessage";
import { GitHubButton } from "./GitHubButton";
import { SubmitButton } from "./SubmitButton";
import { useAuthParams } from "./useAuthParams";

const initialState: AuthFormState = {};

export function LoginForm() {
  const { next, redirectError } = useAuthParams();
  const [state, formAction] = useActionState(signIn, initialState);
  const [resendState, resendAction] = useActionState(resendConfirmation, initialState);

  return (
    <>
      <GitHubButton next={next} label="Continue with GitHub" />
      <div className="auth-divider">
        <span>or with email</span>
      </div>
      <form action={formAction} className="auth-form">
        <input type="hidden" name="next" value={next} />
        <FormMessage error={state.error ?? redirectError ?? undefined} />
        <label className="field">
          <span>Email</span>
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
            Password
            <Link href="/forgot-password" className="field-link">
              Forgot password?
            </Link>
          </span>
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <SubmitButton label="Log in" pendingLabel="Logging in" />
      </form>
      {state.unconfirmed ? (
        <form action={resendAction} className="auth-resend">
          <input type="hidden" name="email" value={state.email ?? ""} />
          <FormMessage error={resendState.error} success={resendState.success} />
          {resendState.success ? null : (
            <SubmitButton
              label="Resend confirmation email"
              pendingLabel="Sending"
              variant="secondary"
            />
          )}
        </form>
      ) : null}
    </>
  );
}
