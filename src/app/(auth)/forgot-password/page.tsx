import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset password — Stellar / Hunt" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="ACCOUNT RECOVERY"
      title={
        <>
          Forgot your <em>password?</em>
        </>
      }
      intro="Enter the email you signed up with and we’ll send you a link to choose a new one."
      footer={
        <>
          Remembered it? <Link href="/login">Back to log in</Link>
        </>
      }
    >
      <Suspense>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
