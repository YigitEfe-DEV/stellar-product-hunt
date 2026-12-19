"use client";

import { useFormStatus } from "react-dom";
import { Icon, type IconName } from "@/components/ui/Icon";

type SubmitButtonProps = {
  label: string;
  pendingLabel: string;
  variant?: "primary" | "secondary";
  icon?: IconName;
};

// Disabled with a pending label and spinner while its parent form's action runs.
export function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
  icon,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const className = variant === "primary" ? "button auth-submit" : "button-secondary auth-submit";

  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {icon && !pending ? <Icon name={icon} size={18} /> : null}
      {pending ? pendingLabel : label}
      {pending ? (
        <span className="spinner" aria-hidden="true" />
      ) : variant === "primary" ? (
        <Icon name="arrowRight" />
      ) : null}
    </button>
  );
}
