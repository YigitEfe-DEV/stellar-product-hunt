"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Icon } from "@/components/ui/Icon";
import { updatePassword, type AuthFormState } from "@/lib/auth/actions";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

const initialState: AuthFormState = {};

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(updatePassword, initialState);

  if (state.success) {
    return (
      <div className="auth-form">
        <FormMessage success={state.success} />
        <Link href="/" className="button auth-submit">
          Go to discovery <Icon name="arrowRight" />
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="auth-form">
      <FormMessage error={state.error} />
      <label className="field">
        <span>New password</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <small>At least 8 characters.</small>
      </label>
      <label className="field">
        <span>Confirm new password</span>
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </label>
      <SubmitButton label="Update password" pendingLabel="Updating" />
    </form>
  );
}
