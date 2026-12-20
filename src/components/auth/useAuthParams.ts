"use client";

import { useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { redirectErrorMessage } from "@/lib/auth/errors";
import { safeRedirectPath } from "@/lib/auth/redirect";

// Reads ?next= (post-auth target, a public localized path) and ?error=
// (from auth redirects). Without ?next=, people land on the home page of
// the current language.
export function useAuthParams() {
  const { lang, dict } = useI18n();
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("error");

  return {
    next: safeRedirectPath(searchParams.get("next"), localizePath(lang, "/")),
    redirectError: errorCode ? redirectErrorMessage(errorCode, dict.auth) : null,
  };
}
