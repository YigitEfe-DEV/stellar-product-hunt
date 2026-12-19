"use client";

import { useActionState } from "react";
import { requestPasswordReset, type AuthFormState } from "@/lib/auth/actions";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";
import { useAuthParams } from "./useAuthParams";

const initialState: AuthFormState = {};

export function ForgotPasswordForm() {
  const { redirectError } = useAuthParams();
  const [state, formAction] = useActionState(requestPasswordReset, initialState);

  if (state.success) {
    return (
      <div className="auth-form">
        <FormMessage success={state.success} />
        <p className="auth-note">The link expires after one hour.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="auth-form">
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
      <SubmitButton label="Send reset link" pendingLabel="Sending" />
    </form>
  );
}
