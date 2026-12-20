"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { FormMessage } from "@/components/auth/FormMessage";
import { LocaleField } from "@/components/auth/LocaleField";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { updateProfile, type ProfileFormState } from "@/lib/profiles/actions";
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  USERNAME_MAX,
  validateUsername,
  type ProfileField,
  type ProfileInput,
} from "@/lib/profiles/validation";

type FieldProps = {
  name: ProfileField;
  label: string;
  hint?: React.ReactNode;
  error?: string;
  children: (props: {
    id: string;
    name: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => React.ReactNode;
};

// Label, control, hint and the field's own error, wired for screen readers.
function Field({ name, label, hint, error, children }: FieldProps) {
  const id = `profile-${name}`;
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        name,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy || undefined,
      })}
      {hint ? <small id={`${id}-hint`}>{hint}</small> : null}
      {error ? (
        <small id={`${id}-error`} className="field-error">
          {error}
        </small>
      ) : null}
    </div>
  );
}

export function ProfileForm({ initial }: { initial: ProfileInput }) {
  const { lang, dict } = useI18n();
  const copy = dict.profileForm;
  const [state, formAction] = useActionState<ProfileFormState, FormData>(updateProfile, {});
  const values = state.values ?? initial;
  const [username, setUsername] = useState(values.username);
  const [bio, setBio] = useState(values.bio ?? "");
  const [touched, setTouched] = useState(false);

  // Live check after the first edit; the server repeats it on save.
  const usernameError = state.errors?.username ?? (touched ? validateUsername(username, dict.profileMessages) : null);
  const saved = state.success ? state.values?.username ?? username : null;

  return (
    <form action={formAction} className="profile-form" noValidate>
      <LocaleField />
      <FormMessage error={state.error} success={state.success} />
      {saved ? (
        <p className="auth-note">
          <Link href={localizePath(lang, `/u/${saved}`)} className="field-link">
            {copy.viewPublicProfile}
          </Link>
        </p>
      ) : null}

      <Field
        name="username"
        label={copy.username}
        error={usernameError ?? undefined}
        hint={format(copy.usernameHint, {
          path: localizePath(lang, `/u/${username || copy.usernamePlaceholder}`),
        })}
      >
        {(props) => (
          <input
            {...props}
            value={username}
            onChange={(event) => {
              setTouched(true);
              // ASCII-only usernames: plain toLowerCase, so "I" becomes "i"
              // (not the Turkish dotless "ı") in every locale.
              setUsername(event.target.value.toLowerCase());
            }}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={USERNAME_MAX}
            required
          />
        )}
      </Field>

      <Field
        name="displayName"
        label={copy.displayName}
        error={state.errors?.displayName}
        hint={copy.displayNameHint}
      >
        {(props) => (
          <input
            {...props}
            defaultValue={values.displayName ?? ""}
            autoComplete="name"
            maxLength={DISPLAY_NAME_MAX}
          />
        )}
      </Field>

      <Field
        name="bio"
        label={copy.bio}
        error={state.errors?.bio}
        hint={format(copy.bioHint, { count: bio.length, max: BIO_MAX })}
      >
        {(props) => (
          <textarea
            {...props}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={4}
            maxLength={BIO_MAX}
          />
        )}
      </Field>

      <Field
        name="websiteUrl"
        label={copy.website}
        error={state.errors?.websiteUrl}
        hint={copy.websiteHint}
      >
        {(props) => (
          <input
            {...props}
            type="url"
            inputMode="url"
            defaultValue={values.websiteUrl ?? ""}
            placeholder="https://"
            autoComplete="url"
          />
        )}
      </Field>

      <Field
        name="githubUrl"
        label={copy.github}
        error={state.errors?.githubUrl}
        hint={copy.githubHint}
      >
        {(props) => (
          <input
            {...props}
            defaultValue={values.githubUrl ?? ""}
            placeholder="github.com/username"
            autoCapitalize="none"
            spellCheck={false}
          />
        )}
      </Field>

      <div className="form-actions">
        <SubmitButton label={copy.save} pendingLabel={copy.saving} />
      </div>
    </form>
  );
}
