"use client";

import { useActionState } from "react";
import { useI18n } from "@/i18n/client";
import { requestPasswordReset, type AuthFormState } from "@/lib/auth/actions";
import { FormMessage } from "./FormMessage";
import { LocaleField } from "./LocaleField";
import { SubmitButton } from "./SubmitButton";
import { useAuthParams } from "./useAuthParams";

const initialState: AuthFormState = {};

export function ForgotPasswordForm() {
  const { dict } = useI18n();
  const copy = dict.auth.form;
  const { redirectError } = useAuthParams();
  const [state, formAction] = useActionState(requestPasswordReset, initialState);

  if (state.success) {
    return (
      <div className="auth-form">
        <FormMessage success={state.success} />
        <p className="auth-note">{copy.linkExpiry}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="auth-form">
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
      <SubmitButton label={copy.sendResetLink} pendingLabel={copy.sending} />
    </form>
  );
}
