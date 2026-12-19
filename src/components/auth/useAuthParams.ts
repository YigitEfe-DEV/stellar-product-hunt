"use client";

import { useSearchParams } from "next/navigation";
import { redirectErrorMessages } from "@/lib/auth/errors";
import { safeRedirectPath } from "@/lib/auth/redirect";

// Reads ?next= (post-auth target) and ?error= (from auth redirects).
export function useAuthParams() {
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("error");

  return {
    next: safeRedirectPath(searchParams.get("next")),
    redirectError: errorCode ? (redirectErrorMessages[errorCode] ?? null) : null,
  };
}
