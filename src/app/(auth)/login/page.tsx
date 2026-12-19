import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in — Stellar / Hunt" };

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="WELCOME BACK"
      title={
        <>
          Log in to <em>Stellar / Hunt.</em>
        </>
      }
      intro="Pick up where you left off: discover projects and connect with builders."
      footer={
        <>
          New here? <Link href="/signup">Create an account</Link>
        </>
      }
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
