import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.auth.signup.metaTitle,
    alternates: localeAlternates(lang, "/signup"),
    robots: { index: false, follow: true },
    openGraph: {
      title: dict.auth.signup.metaTitle,
      description: dict.meta.description,
      url: localeAlternates(lang, "/signup").canonical,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: dict.auth.signup.metaTitle,
      description: dict.meta.description,
    },
  };
}

export default async function SignupPage() {
  const { lang, dict } = await getI18n();
  const copy = dict.auth.signup;
  return (
    <AuthShell
      eyebrow={copy.eyebrow}
      title={copy.title}
      intro={copy.intro}
      footer={
        <>
          {copy.footerPrompt} <Link href={localizePath(lang, "/login")}>{copy.footerLink}</Link>
        </>
      }
    >
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
