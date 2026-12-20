import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { socialMetadata } from "@/lib/metadata/social";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.auth.forgot.metaTitle,
    alternates: localeAlternates(lang, "/forgot-password"),
    robots: { index: false, follow: true },
    ...socialMetadata(lang, { title: dict.auth.forgot.metaTitle, description: dict.meta.description, path: "/forgot-password" }),
  };
}

export default async function ForgotPasswordPage() {
  const { lang, dict } = await getI18n();
  const copy = dict.auth.forgot;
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
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
