import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { localeAlternates } from "@/i18n/config";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.auth.reset.metaTitle,
    alternates: localeAlternates(lang, "/reset-password"),
    robots: { index: false, follow: true },
    openGraph: {
      title: dict.auth.reset.metaTitle,
      description: dict.meta.description,
      url: localeAlternates(lang, "/reset-password").canonical,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: dict.auth.reset.metaTitle,
      description: dict.meta.description,
    },
  };
}

// Reached from the recovery email via /auth/callback. src/proxy.ts sends
// visitors without a session back to /forgot-password.
export default async function ResetPasswordPage() {
  const { dict } = await getI18n();
  const copy = dict.auth.reset;
  return (
    <AuthShell eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro}>
      <ResetPasswordForm />
    </AuthShell>
  );
}
