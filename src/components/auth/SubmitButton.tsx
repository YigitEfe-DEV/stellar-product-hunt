"use client";

import { useFormStatus } from "react-dom";

type SubmitButtonProps = {
  label: string;
  pendingLabel: string;
  variant?: "primary" | "secondary";
};

// Disabled with a pending label while its parent form's action runs.
export function SubmitButton({ label, pendingLabel, variant = "primary" }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const className = variant === "primary" ? "button auth-submit" : "button-secondary auth-submit";

  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? pendingLabel : label}
      {variant === "primary" ? <span aria-hidden="true">{pending ? "…" : "→"}</span> : null}
    </button>
  );
}
