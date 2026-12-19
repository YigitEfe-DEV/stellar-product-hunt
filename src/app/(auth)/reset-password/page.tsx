import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password — Stellar / Hunt" };

// Reached from the recovery email via /auth/callback. src/proxy.ts sends
// visitors without a session back to /forgot-password.
export default function ResetPasswordPage() {
  return (
    <AuthShell
      eyebrow="ACCOUNT RECOVERY"
      title={
        <>
          Choose a new <em>password.</em>
        </>
      }
      intro="Use at least 8 characters. You’ll stay signed in on this device."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
