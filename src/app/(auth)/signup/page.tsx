import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Create account",
  robots: { index: false, follow: true },
};

export default function SignupPage() {
  return (
    <AuthShell
      eyebrow="Free for every Stellar builder"
      title="Create your account"
      intro="Anyone can join. Share what you’re building on Stellar and meet the people behind it."
      footer={
        <>
          Already have an account? <Link href="/login">Log in</Link>
        </>
      }
    >
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
