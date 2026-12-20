"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { updatePassword, type AuthFormState } from "@/lib/auth/actions";
import { FormMessage } from "./FormMessage";
import { LocaleField } from "./LocaleField";
import { SubmitButton } from "./SubmitButton";

const initialState: AuthFormState = {};

export function ResetPasswordForm() {
  const { lang, dict } = useI18n();
  const copy = dict.auth.form;
  const [state, formAction] = useActionState(updatePassword, initialState);

  if (state.success) {
    return (
      <div className="auth-form">
        <FormMessage success={state.success} />
        <Link href={localizePath(lang, "/discover")} className="button auth-submit">
          {copy.goToDiscovery} <Icon name="arrowRight" />
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="auth-form">
      <LocaleField />
      <FormMessage error={state.error} />
      <label className="field">
        <span>{copy.newPassword}</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <small>{copy.passwordHint}</small>
      </label>
      <label className="field">
        <span>{copy.confirmNewPassword}</span>
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </label>
      <SubmitButton label={copy.updatePassword} pendingLabel={copy.updating} />
    </form>
  );
}
