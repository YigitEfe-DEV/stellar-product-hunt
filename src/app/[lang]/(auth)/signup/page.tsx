import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import type { OrbitLogo } from "@/components/space/auth3d/types";
import { localeAlternates, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { projects } from "@/lib/projects/repository";
import { socialMetadata } from "@/lib/metadata/social";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  return {
    title: dict.auth.signup.metaTitle,
    alternates: localeAlternates(lang, "/signup"),
    robots: { index: false, follow: true },
    ...socialMetadata(lang, { title: dict.auth.signup.metaTitle, description: dict.meta.description, path: "/signup" }),
  };
}

const ORBIT_LIMIT = 12;

export default async function SignupPage() {
  const { lang, dict } = await getI18n();
  const copy = dict.auth.signup;
  // Projects from the directory orbit the black hole on decorative cubes; a
  // dozen at most, so the hole stays the subject.
  const orbit: OrbitLogo[] = (await projects.listProjects())
    .sort((a, b) => a.name.localeCompare(b.name, lang))
    .slice(0, ORBIT_LIMIT)
    .map((project) => ({ slug: project.slug, name: project.name, logo: project.logo?.src }));
  return (
    <AuthShell
      eyebrow={copy.eyebrow}
      title={copy.title}
      intro={copy.intro}
      orbit={orbit}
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
