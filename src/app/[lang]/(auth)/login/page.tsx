import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { localeAlternates, localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { productName } from "@/lib/brand";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.auth.login.metaTitle,
    alternates: localeAlternates(lang, "/login"),
    robots: { index: false, follow: true },
    openGraph: {
      title: dict.auth.login.metaTitle,
      description: dict.meta.description,
      url: localeAlternates(lang, "/login").canonical,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: dict.auth.login.metaTitle,
      description: dict.meta.description,
    },
  };
}

export default async function LoginPage() {
  const { lang, dict } = await getI18n();
  const copy = dict.auth.login;
  return (
    <AuthShell
      title={format(copy.title, { product: productName })}
      intro={copy.intro}
      footer={
        <>
          {copy.footerPrompt} <Link href={localizePath(lang, "/signup")}>{copy.footerLink}</Link>
        </>
      }
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
