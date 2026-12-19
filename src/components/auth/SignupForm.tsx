"use client";

import { useActionState } from "react";
import { signUp, type AuthFormState } from "@/lib/auth/actions";
import { FormMessage } from "./FormMessage";
import { GitHubButton } from "./GitHubButton";
import { SubmitButton } from "./SubmitButton";
import { useAuthParams } from "./useAuthParams";

const initialState: AuthFormState = {};

export function SignupForm() {
  const { next, redirectError } = useAuthParams();
  const [state, formAction] = useActionState(signUp, initialState);

  if (state.success) {
    return (
      <div className="auth-form">
        <FormMessage success={state.success} />
        <p className="auth-note">
          Didn’t get it? Check your spam folder, or log in to request a new link.
        </p>
      </div>
    );
  }

  return (
    <>
      <GitHubButton next={next} label="Sign up with GitHub" />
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
          <span>Password</span>
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            aria-describedby="password-hint"
          />
          <small id="password-hint">At least 8 characters.</small>
        </label>
        <SubmitButton label="Create account" pendingLabel="Creating account" />
      </form>
    </>
  );
}
